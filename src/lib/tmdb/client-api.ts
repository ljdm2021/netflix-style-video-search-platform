"use client";

import {
  creditsSchema,
  movieDetailSchema,
  pagedResponseSchema,
  type Credits,
  type MovieDetail,
  type PagedResponse,
} from "@/lib/tmdb/schema";

/**
 * L2 客户端取数层：统一走 /api/tmdb 白名单代理（Key 不落前端），
 * zod 在浏览器侧再做一次边界校验。供 TanStack Query 的 queryFn 使用。
 */

class ClientApiError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ClientApiError";
    this.status = status;
  }
}

async function proxyGet<T>(
  path: string,
  schema: { parse: (data: unknown) => T },
): Promise<T> {
  const res = await fetch(`/api/tmdb/${path}`);
  if (!res.ok) {
    let message = `请求失败（HTTP ${res.status}）`;
    try {
      const body: unknown = await res.json();
      if (body && typeof body === "object" && "error" in body) {
        message = String((body as { error: unknown }).error);
      }
    } catch {
      // 保留默认消息
    }
    throw new ClientApiError(message, res.status);
  }
  return schema.parse(await res.json());
}

export function fetchMovieDetailClient(id: number): Promise<MovieDetail> {
  return proxyGet(`movie/${id}`, movieDetailSchema);
}

export function fetchMovieCreditsClient(id: number): Promise<Credits> {
  return proxyGet(`movie/${id}/credits`, creditsSchema);
}

export function fetchSimilarMoviesClient(id: number): Promise<PagedResponse> {
  return proxyGet(`movie/${id}/similar`, pagedResponseSchema);
}

export function fetchSearchPageClient(
  query: string,
  page: number,
): Promise<PagedResponse> {
  return proxyGet(
    `search/multi?q=${encodeURIComponent(query)}&page=${page}`,
    pagedResponseSchema,
  );
}

export { ClientApiError };
