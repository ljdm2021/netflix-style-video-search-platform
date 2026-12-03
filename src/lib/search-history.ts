"use client";

/**
 * 搜索历史的 localStorage 实现（唯一读写收口）。
 * 数据特征：≤10 条纯字符串、同步读写 —— localStorage 是正确工具，
 * IndexedDB 留给结构化大数据（收藏），不混用。
 * 通过 CustomEvent 通知同页多个实例（下拉面板 / URL 同步）刷新。
 */

export const SEARCH_HISTORY_CHANGED_EVENT = "netflex:search-history-changed";

const STORAGE_KEY = "netflex:search-history";
const MAX_ITEMS = 10;

export function listSearchHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // 只保留非空字符串，损坏项直接剔除
    return parsed.filter(
      (item): item is string => typeof item === "string" && item.trim() !== "",
    );
  } catch {
    return [];
  }
}

/** 新词置顶 + 去重（忽略大小写）+ 上限 10 条，超出淘汰最旧的 */
export function addSearchHistory(rawQuery: string): void {
  const query = rawQuery.trim();
  if (!query) return;
  const history = listSearchHistory().filter(
    (item) => item.toLowerCase() !== query.toLowerCase(),
  );
  history.unshift(query);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, MAX_ITEMS)));
  window.dispatchEvent(new CustomEvent(SEARCH_HISTORY_CHANGED_EVENT));
}

export function removeSearchHistory(rawQuery: string): void {
  const next = listSearchHistory().filter((item) => item !== rawQuery);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(SEARCH_HISTORY_CHANGED_EVENT));
}

export function clearSearchHistory(): void {
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(SEARCH_HISTORY_CHANGED_EVENT));
}
