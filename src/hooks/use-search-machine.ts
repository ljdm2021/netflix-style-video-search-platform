"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { pagedResponseSchema } from "@/lib/tmdb/schema";
import { initialState, searchReducer, type SearchState } from "@/lib/search-machine";

/**
 * 搜索状态机 hook：reducer 管状态，这里管副作用（fetch/abort/时序）。
 *
 * 竞态双保险：
 * 1. AbortController —— 发起新请求前 abort 上一个，从传输层取消过期请求；
 *    被 abort 的 fetch 会抛 AbortError，此处直接 return，绝不写入状态。
 * 2. 请求序号（requestId）—— 即使浏览器不支持取消或响应已到达，
 *    reducer 也会比对 requestId，迟到/过期响应被直接丢弃。
 */
export function useSearchMachine(): {
  state: SearchState;
  input: (query: string) => void;
  request: (query: string) => void;
  reset: () => void;
} {
  const [state, dispatch] = useReducer(searchReducer, initialState);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);

  // 纯输入：只更新状态机的 query，不触发请求（请求由防抖后的 request 发起）
  const input = useCallback((query: string) => {
    dispatch({ type: "input", query });
  }, []);

  const request = useCallback((rawQuery: string) => {
    const query = rawQuery.trim();
    if (!query) {
      dispatch({ type: "reset" });
      return;
    }

    // 双保险之一：取消上一个在途请求
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // 双保险之二：递增请求序号
    const requestId = ++seqRef.current;
    dispatch({ type: "request", query, requestId });

    void (async () => {
      try {
        const res = await fetch(`/api/tmdb/search/multi?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`搜索服务异常（HTTP ${res.status}）`);
        }
        const data = pagedResponseSchema.parse(await res.json());
        dispatch({
          type: "success",
          requestId,
          results: data.results,
          totalPages: data.total_pages,
        });
      } catch (error) {
        // 被 abort 的请求：过期了，静默丢弃，不进入任何状态
        if (controller.signal.aborted) return;
        dispatch({
          type: "error",
          requestId,
          message: error instanceof Error ? error.message : "搜索失败，请稍后重试",
        });
      }
    })();
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    dispatch({ type: "reset" });
  }, []);

  // 组件卸载时兜底取消在途请求
  useEffect(() => () => abortRef.current?.abort(), []);

  return { state, input, request, reset };
}
