// 端到端验证 /api/proxy：确认服务端能从 cookie 解出 token 并注入 Authorization
const http = require('http')
const { encode } = require('next-auth/jwt')
const fs = require('fs')

const SECRET = fs.readFileSync('.env', 'utf8').match(/^JWT_SECRET=(.*)$/m)[1].trim()
const ECHO_PORT = 3999
const NEXT_PORT = process.env.NEXT_PORT || 3114

const received = []
const echo = http.createServer((req, res) => {
  // 流式端点：分 3 次、每次间隔 200ms 输出，用于验证代理没有缓冲
  if (req.url.startsWith('/stream')) {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
    let i = 0
    const timer = setInterval(() => {
      res.write(`data: chunk-${i}\n\n`)
      if (++i === 3) {
        clearInterval(timer)
        res.end()
      }
    }, 200)
    return
  }

  let body = ''
  req.on('data', c => (body += c))
  req.on('end', () => {
    received.push({
      method: req.method,
      url: req.url,
      authorization: req.headers.authorization || null,
      contentType: req.headers['content-type'] || null,
      body: body || null,
    })
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ ok: true }))
  })
})

const check = (name, cond, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`)
  if (!cond) process.exitCode = 1
}

;(async () => {
  await new Promise(r => echo.listen(ECHO_PORT, '127.0.0.1', r))

  // next-auth v4 的会话 JWT 不带 salt（salt 是 v5 才强制的）
  const cookieValue = await encode({
    token: { sub: 'u1', accessToken: 'ACCESS_TOKEN_ABC', refreshToken: 'R1' },
    secret: SECRET,
  })

  const base = `http://127.0.0.1:${NEXT_PORT}/api/proxy`

  // 1. 带登录态 GET
  let res = await fetch(`${base}/cards/all?page=2&pageSize=5`, {
    headers: { cookie: `next-auth.session-token=${cookieValue}` },
  })
  let echo_ = received.at(-1)
  check('带 cookie 的 GET 返回 200', res.status === 200, `status=${res.status}`)
  check('路径与查询串正确转发', echo_ && echo_.url === '/cards/all?page=2&pageSize=5', echo_ && echo_.url)
  check('服务端注入了 Authorization', echo_ && echo_.authorization === 'Bearer ACCESS_TOKEN_ABC', String(echo_ && echo_.authorization))

  // 2. 匿名 GET：不应带 Authorization
  res = await fetch(`${base}/cards/new`)
  echo_ = received.at(-1)
  check('匿名请求不带 Authorization', echo_ && echo_.authorization === null, String(echo_ && echo_.authorization))

  // 3. 客户端伪造的 Authorization 必须被丢弃
  res = await fetch(`${base}/cards/new`, { headers: { authorization: 'Bearer FAKE' } })
  echo_ = received.at(-1)
  check('丢弃客户端自带的 Authorization', echo_ && echo_.authorization === null, String(echo_ && echo_.authorization))

  // 4. POST body 透传
  res = await fetch(`${base}/Card`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: `next-auth.session-token=${cookieValue}`,
    },
    body: JSON.stringify({ title: 't', url: 'https://example.com' }),
  })
  echo_ = received.at(-1)
  check('POST 方法与 body 正常转发', echo_ && echo_.method === 'POST' && echo_.body.includes('example.com'), String(echo_ && echo_.body))

  // 5. 路径穿越被拦截
  res = await fetch(`${base}/cards/%2e%2e%2f%2e%2e%2fsecret`)
  check('拦截路径穿越', res.status === 400, `status=${res.status} 转发到=${received.at(-1)?.url}`)

  // 6. 流式响应透传（不能被缓冲）
  const streamT0 = Date.now()
  res = await fetch(`${base}/stream`)
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  const arrivals = []
  let acc = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    acc += decoder.decode(value, { stream: true })
    arrivals.push(Date.now() - streamT0)
  }
  const first = arrivals[0] ?? 0
  const last = arrivals.at(-1) ?? 0
  check('流式响应分块到达（未被缓冲）', arrivals.length >= 2 && (last - first) > 150, `chunks=${arrivals.length} 首块=${first}ms 末块=${last}ms`)
  check('流式内容完整', acc.includes('chunk-0') && acc.includes('chunk-2'), JSON.stringify(acc.trim().slice(0, 40)))

  echo.close()
})()
