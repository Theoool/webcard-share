// lib/queryClient.ts
import { QueryClient } from '@tanstack/react-query';
import { signOut } from 'next-auth/react';
import { apiFetch } from '@/lib/api';

const fetchApi = async (url: string, options: RequestInit = {}) => {
  const response = await apiFetch(url, options);
  if (!response.ok) throw { status: response.status, message: response.statusText };

  return await response.json();
};

/** 这些接口不需要登录态，避免未登录时反复触发鉴权流程 */
const PUBLIC_ENDPOINTS = ['/cards/new', '/cards/all'];

/** 把刷新得到的 accessToken 写回 next-auth 的 JWT（走官方的 session update 流程） */
const persistToken = async (accessToken: string) => {
  const csrfRes = await fetch('/api/auth/csrf');
  if (!csrfRes.ok) throw new Error('获取 csrfToken 失败');
  const { csrfToken } = await csrfRes.json();

  const res = await fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csrfToken, data: { accessToken } }),
  });
  if (!res.ok) throw new Error('更新会话失败');
};

/**
 * 刷新 accessToken。
 * 注意：请求走代理，Authorization 由服务端注入；这里只需要 refreshToken。
 */
const refreshAccessToken = async (session: any): Promise<string | null> => {
  try {
    if (!session?.refreshToken) throw new Error('缺少 refreshToken');

    const res = await apiFetch('/auth/refreshtoken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshtoken: session.refreshToken }),
    });

    if (!res.ok) throw new Error(`刷新失败: ${res.status}`);

    const data = await res.json();
    const newToken: string | undefined = data?.accessToken;
    if (!newToken) throw new Error('刷新响应中没有 accessToken');

    await persistToken(newToken);
    return newToken;
  } catch (error) {
    console.error('刷新登录状态失败，已退出登录', error);
    signOut();
    return null;
  }
};

/** 并发请求同时 401 时只刷新一次，其余请求复用同一个 Promise */
let refreshPromise: Promise<string | null> | null = null;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: async ({ queryKey }) => {
        const [url] = queryKey as [string];

        try {
          return await fetchApi(url);
        } catch (error: any) {
          if (error?.status !== 401) throw error;

          // 公开接口不该触发鉴权流程
          if (PUBLIC_ENDPOINTS.includes(url)) throw error;

          const session = await import('next-auth/react').then((mod) => mod.getSession());
          if (!session) throw new Error('Unauthorized');

          if (!refreshPromise) {
            refreshPromise = refreshAccessToken(session).finally(() => {
              refreshPromise = null;
            });
          }
          const newToken = await refreshPromise;
          if (!newToken) throw error;

          // 新 token 已写入 JWT cookie，重试时由代理注入
          return await fetchApi(url);
        }
      },

      retry: false,
    },
  },
});
