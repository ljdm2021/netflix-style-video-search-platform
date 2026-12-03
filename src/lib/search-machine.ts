import type { MediaSummary } from "./tmdb/schema";

/**
 * 搜索状态机（纯函数，零依赖 React，可独立单测）。
 *
 * 状态转移图：
 *
 *            +---------------------------------+
 *            | input(q 非空) / request          |
 *            v                                 |
 *  idle ──input──> typing ──request──> loading ──success(有结果)──> success
 *   ^               ^  ^                 |  |
 *   |               |  |                 |  +─success(0 条)──> empty
 *   +──reset────────+  +────input────────+  +─error──> error
 *                                            |
 *                                            +─ request(q') 回到 loading
 *
 * 合法转移之外的 input 事件一律收敛为 typing；success/error 携带过期
 * requestId（stale）时被直接丢弃 —— 这是竞态处理的第二道保险
 * （第一道是 hook 层的 AbortController，见 use-search-machine.ts）。
 */

export type SearchStatus =
  | "idle" // 未输入任何内容
  | "typing" // 输入中，等待防抖触发请求
  | "loading" // 请求在途
  | "success" // 有结果
  | "empty" // 请求成功但 0 条
  | "error"; // 请求失败

export type SearchState =
  | { status: "idle" }
  | { status: "typing"; query: string }
  | { status: "loading"; query: string; requestId: number }
  | {
      status: "success";
      query: string;
      requestId: number;
      results: MediaSummary[];
      totalPages: number;
    }
  | { status: "empty"; query: string; requestId: number }
  | { status: "error"; query: string; requestId: number; message: string };

export type SearchEvent =
  | { type: "input"; query: string }
  | { type: "request"; query: string; requestId: number }
  | {
      type: "success";
      requestId: number;
      results: MediaSummary[];
      totalPages: number;
    }
  | { type: "error"; requestId: number; message: string }
  | { type: "reset" };

export const initialState: SearchState = { status: "idle" };

export function searchReducer(state: SearchState, event: SearchEvent): SearchState {
  switch (event.type) {
    case "input": {
      const query = event.query;
      // 空串 / 纯空白回退 idle，其余任何状态都收敛为 typing
      if (!query.trim()) return initialState;
      return { status: "typing", query };
    }

    case "request": {
      // loading + request：直接换装为新一轮 loading（旧请求由 abort 处理）
      return { status: "loading", query: event.query, requestId: event.requestId };
    }

    case "success": {
      // stale 响应丢弃：只接受当前在途 requestId 的结果
      if (state.status !== "loading" || state.requestId !== event.requestId) {
        return state;
      }
      if (event.results.length === 0) {
        return { status: "empty", query: state.query, requestId: event.requestId };
      }
      return {
        status: "success",
        query: state.query,
        requestId: event.requestId,
        results: event.results,
        totalPages: event.totalPages,
      };
    }

    case "error": {
      // stale 错误同样丢弃：报错只允许覆盖对应的在途请求
      if (state.status !== "loading" || state.requestId !== event.requestId) {
        return state;
      }
      return {
        status: "error",
        query: state.query,
        requestId: event.requestId,
        message: event.message,
      };
    }

    case "reset":
      return initialState;

    default: {
      // 穷举检查：新增事件时这里会编译报错
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}
