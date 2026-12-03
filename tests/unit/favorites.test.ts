import { beforeEach, describe, expect, it } from "vitest";
import {
  FAVORITES_CHANGED_EVENT,
  isFavorite,
  listFavorites,
  toggleFavorite,
} from "../../src/lib/favorites";

type Store = Record<string, string>;
const store: Store = {};
const KEY = "netflex:favorites";

// node 测试环境的最小 window 桩（localStorage + 事件）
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
    dispatchEvent: (event: { type: string }) => event.type === FAVORITES_CHANGED_EVENT,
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

const sample = {
  id: 27205,
  title: "Inception",
  posterPath: "/9gk7.jpg",
  releaseYear: "2010",
  voteAverage: 8.4,
};

describe("favorites (localStorage)", () => {
  beforeEach(() => {
    delete store[KEY];
  });

  it("初始状态为空且未收藏", () => {
    expect(listFavorites()).toEqual([]);
    expect(isFavorite(sample.id)).toBe(false);
  });

  it("toggle 加入后可查到，再切一次移除", () => {
    expect(toggleFavorite(sample)).toBe(true);
    expect(isFavorite(sample.id)).toBe(true);
    expect(listFavorites()).toHaveLength(1);

    expect(toggleFavorite(sample)).toBe(false);
    expect(isFavorite(sample.id)).toBe(false);
  });

  it("重复加入按 id 去重，不产生重复项", () => {
    toggleFavorite(sample);
    toggleFavorite(sample);
    toggleFavorite(sample);
    expect(listFavorites()).toHaveLength(1);
  });

  it("损坏的存储内容容错为空列表", () => {
    store[KEY] = "{broken json";
    expect(listFavorites()).toEqual([]);
    expect(isFavorite(sample.id)).toBe(false);
  });

  it("存储内容不是数组时容错为空列表", () => {
    store[KEY] = JSON.stringify({ foo: 1 });
    expect(listFavorites()).toEqual([]);
  });
});
