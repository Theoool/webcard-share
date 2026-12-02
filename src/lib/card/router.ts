import { toast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";

type AiConfig = {
  model?: string;
  apikey?: string;
  BaseURl?: string;
};

export type ApiResult<T = any> =
  | { success: true; data: T }
  | { success: false; error: string };

interface RequestOptions extends Omit<RequestInit, "headers"> {
  headers?: Record<string, string>;
}

/**
 * 统一的请求封装。
 * 注意：响应体只能读取一次，这里先取出文本再解析，
 * 避免之前「先 json() 再判断 res.ok / 再 json()」导致请求必然失败的问题。
 */
async function requestJson<T = any>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const { headers, body, ...rest } = options;

  try {
    // 同源代理，登录态由服务端注入，不再手动带 Authorization
    const response = await apiFetch(path, {
      ...rest,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body,
    });

    if (!response.ok) {
      return { success: false, error: `HTTP error! status: ${response.status}` };
    }

    // 有些接口成功时返回空响应体，这里做兼容
    const text = await response.text();
    return { success: true, data: (text ? JSON.parse(text) : null) as T };
  } catch (error) {
    console.error("Fetch failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

const aiHeaders = ({ model, apikey, BaseURl }: AiConfig) => ({
  "x-ai-model": model ?? "",
  "x-api-key": apikey ?? "",
  "x-ai-baseurl": BaseURl ?? "",
});

const getCardProps = (url: string, ai: AiConfig) =>
  requestJson("/search/cards/meta", {
    method: "POST",
    headers: aiHeaders(ai),
    body: JSON.stringify({ url }),
  });

const getNomCardProps = (url: string, ai: AiConfig) =>
  requestJson(`/cards/NomCard?url=${encodeURIComponent(url)}`, {
    method: "GET",
    headers: aiHeaders(ai),
  });

interface carddata {
  UserFavoriteId?: string;
  image: string;
  tags: string[];
  title: string;
  url: string;
  content: string;
}

const addCard = async (data: carddata): Promise<ApiResult> => {
  const result = await requestJson("/Card", {
    method: "POST",
    body: JSON.stringify({ ...data }),
  });

  if (!result.success) {
    toast({
      title: "Uh oh! 发生了一些错误.",
      description: "There was a problem with your request.",
    });
  }

  return result;
};

const SaveCards = async ({ url, UserFavoriteId }: { url: string; UserFavoriteId: string }): Promise<ApiResult> => {
  const result = await requestJson("/cards/SaveCards", {
    method: "POST",
    body: JSON.stringify({ url, UserFavoriteId }),
  });

  if (!result.success) {
    toast({
      title: "Uh oh! 发生了一些错误.",
      description: "There was a problem with your request.",
    });
    return result;
  }

  toast({
    title: "全部创建成功",
    description: "卡片已保存到收藏夹",
    duration: 2000,
  });

  return result;
};

const SaveUsers = async ({ user }: { user: unknown }) => {
  const result = await requestJson("/auth/UpDataUser", {
    method: "POST",
    body: JSON.stringify(user),
  });

  // 保持原有返回结构：成功返回后端数据，失败返回错误对象
  return result.success ? result.data : result;
};

const PostCreate = async (data: unknown) => {
  const result = await requestJson("/UserFavorites/createFavorite", {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!result.success) {
    toast({
      title: "Uh oh! 发生了一些错误.",
      description: "There was a problem with your request.",
    });
    return;
  }

  toast({
    title: "创建成功",
    description: "收藏夹已创建",
  });

  return data;
};

export { getCardProps, getNomCardProps, addCard, PostCreate, SaveCards, SaveUsers };
