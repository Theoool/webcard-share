import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'

/**
 * 后端请求代理：/api/proxy/* -> ${NESTJS_URL}/*
 *
 * 目的：
 * 1. 浏览器不再需要持有 accessToken（只在服务端从 next-auth 的 JWT cookie 里取）；
 * 2. 客户端不再直连后端地址，避免把内网地址/CORS 配置暴露出去；
 * 3. 统一在这里加超时与错误处理。
 *
 * 注意：socket.io 的实时进度推送无法走 Route Handler，ws.ts 仍然直连后端。
 */
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const BACKEND = (process.env.NESTJS_URL ?? process.env.NEXT_PUBLIC_NESTJS_API_URL ?? '').replace(/\/$/, '')

/** 这些头由 fetch/undici 自己处理，转发会出错或造成响应异常 */
const SKIP_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'accept-encoding',
  'cookie',
  'authorization',
])

const SKIP_RESPONSE_HEADERS = new Set([
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
  'keep-alive',
])

const TIMEOUT_MS = 60_000

type Ctx = { params: Promise<{ path: string[] }> }

/**
 * 从当前请求的 cookie 中解出 next-auth 的 JWT，取出 accessToken。
 * next-auth v4 的 getToken 需要 { cookies, headers } 形态的普通对象，
 * 直接传 NextRequest 会取不到 cookie，所以这里先摊平成 map。
 */
async function readAccessToken(req: NextRequest): Promise<string | null> {
  const cookies = Object.fromEntries(req.cookies.getAll().map(c => [c.name, c.value]))

  // http 与 https 下的 cookie 名不同，两个都试一遍
  const candidates = [
    { cookieName: '__Secure-next-auth.session-token', secureCookie: true },
    { cookieName: 'next-auth.session-token', secureCookie: false },
  ].filter(c => cookies[c.cookieName])

  for (const { cookieName, secureCookie } of candidates) {
    try {
      const token = await getToken({
        req: {
          cookies,
          headers: Object.fromEntries(req.headers.entries()),
        } as any,
        secret: process.env.JWT_SECRET,
        cookieName,
        secureCookie,
      })
      const accessToken = (token as any)?.accessToken
      if (typeof accessToken === 'string' && accessToken) return accessToken
    } catch (error) {
      console.error('[proxy] 解析 JWT 失败:', error)
    }
  }

  return null
}

async function forward(req: NextRequest, ctx: Ctx) {
  if (!BACKEND) {
    return NextResponse.json({ message: '后端地址未配置' }, { status: 500 })
  }

  const { path } = await ctx.params

  // 逐段解码后校验，防止用 %2e%2e%2f 之类绕过跳转到后端之外
  const segments = path.map(seg => {
    try {
      return decodeURIComponent(seg)
    } catch {
      return seg
    }
  })
  if (segments.some(s => s === '.' || s === '..' || s.includes('/') || s.includes('\\'))) {
    return NextResponse.json({ message: '非法路径' }, { status: 400 })
  }

  const search = new URL(req.url).search
  const target = `${BACKEND}/${segments.map(encodeURIComponent).join('/')}${search}`

  const headers = new Headers()
  req.headers.forEach((value, key) => {
    if (!SKIP_REQUEST_HEADERS.has(key.toLowerCase())) headers.set(key, value)
  })

  // 始终丢弃客户端自带的 Authorization，改由服务端注入
  const accessToken = await readAccessToken(req)
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`)

  const method = req.method.toUpperCase()
  const hasBody = !['GET', 'HEAD'].includes(method)

  try {
    const upstream = await fetch(target, {
      method,
      headers,
      body: hasBody ? req.body : undefined,
      // 流式请求体需要 half duplex
      ...(hasBody ? { duplex: 'half' } : {}),
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    } as RequestInit)

    const responseHeaders = new Headers()
    upstream.headers.forEach((value, key) => {
      if (!SKIP_RESPONSE_HEADERS.has(key.toLowerCase())) responseHeaders.set(key, value)
    })

    // 直接把上游流（例如 SSE）透传回去，不做缓冲
    return new NextResponse(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    })
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'TimeoutError'
    console.error('[proxy] 请求后端失败:', target, error)
    return NextResponse.json(
      { message: aborted ? '后端响应超时' : '后端服务不可用' },
      { status: aborted ? 504 : 502 }
    )
  }
}

export const GET = forward
export const POST = forward
export const PUT = forward
export const PATCH = forward
export const DELETE = forward
export const HEAD = forward
