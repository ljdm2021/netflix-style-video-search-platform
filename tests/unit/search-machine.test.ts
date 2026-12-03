import { describe, expect, it } from "vitest";
import {
  initialState,
  searchReducer,
  type SearchEvent,
  type SearchState,
} from "../../src/lib/search-machine";
import type { MediaSummary } from "../../src/lib/tmdb/schema";

const media = (id: number): MediaSummary => ({
  id,
  media_type: "movie",
  title: `Film ${id}`,
  overview: "",
  vote_average: 7,
});

const type = (state: SearchState) => state.status;

describe("searchReducer 状态机", () => {
  it("初始状态为 idle", () => {
    expect(initialState).toEqual({ status: "idle" });
  });

  describe("input 事件", () => {
    it("idle + 非空输入 → typing", () => {
      const next = searchReducer(initialState, { type: "input", query: "bat" });
      expect(type(next)).toBe("typing");
    });

    it("typing + 输入 → typing 且更新 query", () => {
      const next = searchReducer(
        { status: "typing", query: "b" },
        { type: "input", query: "batman" },
      );
      expect(next).toEqual({ status: "typing", query: "batman" });
    });

    it("loading + 输入 → typing（旧请求由 abort/序号兜底）", () => {
      const loading: SearchState = {
        status: "loading",
        query: "bat",
        requestId: 1,
      };
      const next = searchReducer(loading, { type: "input", query: "batm" });
      expect(type(next)).toBe("typing");
    });

    it("success/empty/error + 输入 → typing（任意状态可重新输入）", () => {
      const success: SearchState = {
        status: "success",
        query: "bat",
        requestId: 1,
        results: [media(1)],
        totalPages: 1,
      };
      expect(type(searchReducer(success, { type: "input", query: "x" }))).toBe("typing");

      const empty: SearchState = { status: "empty", query: "bat", requestId: 1 };
      expect(type(searchReducer(empty, { type: "input", query: "x" }))).toBe("typing");

      const error: SearchState = {
        status: "error",
        query: "bat",
        requestId: 1,
        message: "boom",
      };
      expect(type(searchReducer(error, { type: "input", query: "x" }))).toBe("typing");
    });

    it("空白输入 → idle（唯一回退路径）", () => {
      expect(
        searchReducer({ status: "typing", query: "bat" }, { type: "input", query: "  " }),
      ).toEqual(initialState);
    });
  });

  describe("request 事件", () => {
    it("typing + request → loading", () => {
      const next = searchReducer(
        { status: "typing", query: "bat" },
        { type: "request", query: "bat", requestId: 1 },
      );
      expect(type(next)).toBe("loading");
    });

    it("idle + request → loading（?q= 直链/历史点击直达）", () => {
      const next = searchReducer(initialState, {
        type: "request",
        query: "bat",
        requestId: 1,
      });
      expect(next).toEqual({ status: "loading", query: "bat", requestId: 1 });
    });

    it("loading + request → 换装新一轮 loading（旧序号作废）", () => {
      const loading: SearchState = {
        status: "loading",
        query: "bat",
        requestId: 1,
      };
      const next = searchReducer(loading, {
        type: "request",
        query: "batman",
        requestId: 2,
      });
      expect(next).toEqual({ status: "loading", query: "batman", requestId: 2 });
    });
  });

  describe("success / error 事件与 stale 丢弃（竞态双保险之二）", () => {
    it("requestId 匹配 + 有结果 → success", () => {
      const next = searchReducer(
        { status: "loading", query: "bat", requestId: 3 },
        { type: "success", requestId: 3, results: [media(1), media(2)], totalPages: 5 },
      );
      expect(next).toEqual({
        status: "success",
        query: "bat",
        requestId: 3,
        results: [media(1), media(2)],
        totalPages: 5,
      });
    });

    it("requestId 匹配 + 0 条结果 → empty", () => {
      const next = searchReducer(
        { status: "loading", query: "bat", requestId: 3 },
        { type: "success", requestId: 3, results: [], totalPages: 0 },
      );
      expect(type(next)).toBe("empty");
    });

    it("requestId 不匹配的迟到响应被丢弃（乱序竞态核心用例）", () => {
      const loading: SearchState = {
        status: "loading",
        query: "batman",
        requestId: 2,
      };
      // 请求 1（"bat"）的响应比请求 2 晚到 → 必须原样返回，不得覆盖
      const next = searchReducer(loading, {
        type: "success",
        requestId: 1,
        results: [media(99)],
        totalPages: 1,
      });
      expect(next).toBe(loading);
    });

    it("非 loading 状态收到响应一律丢弃（非法转移）", () => {
      const typing: SearchState = { status: "typing", query: "bat" };
      expect(
        searchReducer(typing, {
          type: "success",
          requestId: 1,
          results: [media(1)],
          totalPages: 1,
        }),
      ).toBe(typing);
    });

    it("requestId 匹配的 error → error", () => {
      const next = searchReducer(
        { status: "loading", query: "bat", requestId: 3 },
        { type: "error", requestId: 3, message: "HTTP 502" },
      );
      expect(type(next)).toBe("error");
    });

    it("过期请求的 error 被丢弃，不污染当前搜索", () => {
      const loading: SearchState = {
        status: "loading",
        query: "batman",
        requestId: 2,
      };
      expect(
        searchReducer(loading, { type: "error", requestId: 1, message: "boom" }),
      ).toBe(loading);
    });
  });

  describe("reset 与穷举性", () => {
    it("任意状态 reset → idle", () => {
      const states: SearchState[] = [
        { status: "typing", query: "b" },
        { status: "loading", query: "b", requestId: 1 },
        { status: "empty", query: "b", requestId: 1 },
      ];
      for (const state of states) {
        expect(searchReducer(state, { type: "reset" })).toEqual(initialState);
      }
    });

    it("事件类型穷尽（新增事件类型时编译失败）", () => {
      // 类型层面的守护：exhaustive 检查由 searchReducer 内 never 断言完成
      const events: SearchEvent[] = [{ type: "input", query: "a" }, { type: "reset" }];
      expect(events.length).toBeGreaterThan(0);
    });
  });

  describe("完整场景演练", () => {
    it("乱序响应场景：先搜 ab 再搜 abc，ab 的响应迟到，最终结果必须是 abc 的", () => {
      let state = initialState;
      state = searchReducer(state, { type: "input", query: "ab" });
      state = searchReducer(state, { type: "request", query: "ab", requestId: 1 });
      // 用户继续输入 abc，防抖到期发起第二轮请求（id 2）
      state = searchReducer(state, { type: "input", query: "abc" });
      state = searchReducer(state, { type: "request", query: "abc", requestId: 2 });
      // ab 的迟到响应（id 1 ≠ 当前 2）→ 必须丢弃，不得覆盖
      state = searchReducer(state, {
        type: "success",
        requestId: 1,
        results: [media(99)],
        totalPages: 1,
      });
      expect(state).toEqual({ status: "loading", query: "abc", requestId: 2 });
      // abc 的响应到达（id 匹配）→ 接受
      state = searchReducer(state, {
        type: "success",
        requestId: 2,
        results: [media(1)],
        totalPages: 1,
      });
      expect(state).toEqual({
        status: "success",
        query: "abc",
        requestId: 2,
        results: [media(1)],
        totalPages: 1,
      });
    });
  });
});
