/**
 * 浏览器侧的请求统一走同源代理 /api/proxy/*，
 * accessToken 由服务端从 next-auth 的 JWT cookie 中取出并注入，
 * 前端不再需要（也拿不到）token。
 */
export function proxyUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `/api/proxy${normalized}`
}

export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(proxyUrl(path), init)
}

export async function apiJson<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await apiFetch(path, init)
  if (!res.ok) {
    throw { status: res.status, message: res.statusText }
  }
  return res.json()
}
