import { beforeEach, describe, expect, it } from "vitest";
import {
  addSearchHistory,
  clearSearchHistory,
  listSearchHistory,
  removeSearchHistory,
} from "../../src/lib/search-history";

type Store = Record<string, string>;
const store: Store = {};
const KEY = "netflex:search-history";

// node 测试环境的最小 window 桩（与 favorites.test.ts 同一套）
Object.defineProperty(globalThis, "window", {
  value: {
    localStorage: {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
    },
    dispatchEvent: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    CustomEvent: class CustomEvent {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    },
  },
});

describe("searchHistory (localStorage)", () => {
  beforeEach(() => {
    delete store[KEY];
  });

  it("初始状态为空", () => {
    expect(listSearchHistory()).toEqual([]);
  });

  it("新词置顶，后加的排最前", () => {
    addSearchHistory("batman");
    addSearchHistory("inception");
    expect(listSearchHistory()).toEqual(["inception", "batman"]);
  });

  it("重复搜索去重并置顶（忽略大小写）", () => {
    addSearchHistory("batman");
    addSearchHistory("inception");
    addSearchHistory("BATMAN");
    expect(listSearchHistory()).toEqual(["BATMAN", "inception"]);
  });

  it("上限 10 条，超出淘汰最旧的", () => {
    for (let i = 1; i <= 12; i++) {
      addSearchHistory(`film-${i}`);
    }
    const history = listSearchHistory();
    expect(history).toHaveLength(10);
    expect(history[0]).toBe("film-12");
    expect(history).not.toContain("film-1");
  });

  it("空串与纯空白不写入", () => {
    addSearchHistory("   ");
    expect(listSearchHistory()).toEqual([]);
  });

  it("单条删除与全清", () => {
    addSearchHistory("a");
    addSearchHistory("b");
    removeSearchHistory("a");
    expect(listSearchHistory()).toEqual(["b"]);
    clearSearchHistory();
    expect(listSearchHistory()).toEqual([]);
  });

  it("损坏的存储内容容错为空列表", () => {
    store[KEY] = "{broken json";
    expect(listSearchHistory()).toEqual([]);
    store[KEY] = JSON.stringify({ foo: 1 });
    expect(listSearchHistory()).toEqual([]);
    // 非字符串项被剔除而非整体丢弃
    store[KEY] = JSON.stringify(["ok", 42, null, ""]);
    expect(listSearchHistory()).toEqual(["ok"]);
  });
});
