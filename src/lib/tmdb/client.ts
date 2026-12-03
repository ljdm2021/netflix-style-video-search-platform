import "server-only";

import type { ZodType } from "zod";

/**
 * TMDB 低层 HTTP 客户端（仅服务端使用）：
 * - API Key 只从环境变量读取，永不进入前端 bundle
 * - 统一超时（8s）+ 最多 2 次重试（指数退避，仅针对网络错误 / 5xx / 429）
 * - zod schema 在边界校验响应，畸形数据在此报错而非深入 UI 层
 * - 所有失败归一为 TmdbError，调用方无需感知 fetch 细节
 */

const DEFAULT_BASE_URL = "https://api.themoviedb.org/3";
const TIMEOUT_MS = 8_000;
const MAX_RETRIES = 2;
const DEFAULT_LANGUAGE = "zh-CN";

export class TmdbError extends Error {
  readonly status?: number;

  constructor(message: string, options?: { status?: number; cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.name = "TmdbError";
    this.status = options?.status;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildUrl(
  path: string,
  params: Record<string, string | number | boolean | undefined>,
): URL {
  const baseUrl = process.env.TMDB_BASE_URL?.trim() || DEFAULT_BASE_URL;
  const url = new URL(`${baseUrl.replace(/\/$/, "")}/${path.replace(/^\//, "")}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }
  return url;
}

async function requestOnce<T>(
  url: URL,
  schema: ZodType<T>,
  fetchOptions: { revalidate?: number; tags?: string[] },
): Promise<T> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { accept: "application/json" },
    ...(fetchOptions.revalidate !== undefined || fetchOptions.tags
      ? {
          next: {
            ...(fetchOptions.revalidate !== undefined
              ? { revalidate: fetchOptions.revalidate }
              : {}),
            ...(fetchOptions.tags ? { tags: fetchOptions.tags } : {}),
          },
        }
      : {}),
  });

  if (!response.ok) {
    throw new TmdbError(`TMDB 请求失败：HTTP ${response.status} ${response.statusText}`, {
      status: response.status,
    });
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch (error) {
    throw new TmdbError("TMDB 响应不是合法 JSON", { cause: error });
  }

  try {
    return schema.parse(json);
  } catch (error) {
    throw new TmdbError(`TMDB 响应结构校验失败（接口字段可能已变更）：${url.pathname}`, {
      cause: error,
    });
  }
}

export async function tmdbFetch<T>(
  path: string,
  schema: ZodType<T>,
  params: Record<string, string | number | boolean | undefined> = {},
  options: { revalidate?: number; tags?: string[] } = {},
): Promise<T> {
  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (!apiKey) {
    throw new TmdbError("TMDB_API_KEY 未配置，请在 .env.local 中填入后再访问");
  }
  const url = buildUrl(path, {
    ...params,
    api_key: apiKey,
    language: DEFAULT_LANGUAGE,
  });

  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      await sleep(2 ** (attempt - 1) * 500);
    }
    try {
      return await requestOnce(url, schema, options);
    } catch (error) {
      lastError = error;
      // 4xx 属于确定性失败（Key 错误 / 路径不存在），重试无意义
      if (
        error instanceof TmdbError &&
        error.status !== undefined &&
        error.status < 500 &&
        error.status !== 429
      ) {
        throw error;
      }
    }
  }

  if (lastError instanceof TmdbError) {
    throw new TmdbError(`TMDB 请求重试 ${MAX_RETRIES} 次后仍失败：${lastError.message}`, {
      status: lastError.status,
      cause: lastError,
    });
  }
  if (lastError instanceof Error && lastError.name === "TimeoutError") {
    throw new TmdbError(`TMDB 请求超时（${TIMEOUT_MS / 1000}s）：${url.pathname}`, {
      cause: lastError,
    });
  }
  throw new TmdbError(`TMDB 网络请求失败：${url.pathname}`, { cause: lastError });
}
