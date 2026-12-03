"use client";

/**
 * 收藏的 localStorage 简版实现（M1 保链路用）。
 * M4 阶段将替换为 Dexie/IndexedDB：本文件作为唯一读写收口，届时仅需替换实现。
 * 通过 CustomEvent 通知同页多个按钮实例（模态 + 独立页）同步状态。
 */

export type FavoriteItem = {
  id: number;
  title: string;
  posterPath: string | null;
  releaseYear: string;
  voteAverage: number;
  addedAt: number;
};

const STORAGE_KEY = "netflex:favorites";
export const FAVORITES_CHANGED_EVENT = "netflex:favorites-changed";
const MAX_ITEMS = 200;

function read(): FavoriteItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FavoriteItem =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as FavoriteItem).id === "number",
    );
  } catch {
    return [];
  }
}

function write(items: FavoriteItem[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(FAVORITES_CHANGED_EVENT));
}

export function listFavorites(): FavoriteItem[] {
  return read().sort((a, b) => b.addedAt - a.addedAt);
}

export function isFavorite(id: number): boolean {
  return read().some((item) => item.id === id);
}

/** 返回切换后的收藏状态（true = 已加入） */
export function toggleFavorite(item: Omit<FavoriteItem, "addedAt">): boolean {
  const items = read();
  if (items.some((existing) => existing.id === item.id)) {
    write(items.filter((existing) => existing.id !== item.id));
    return false;
  }
  const next = items.filter((existing) => existing.id !== item.id);
  next.push({ ...item, addedAt: Date.now() });
  // 超出上限时按加入时间淘汰最旧的
  write(next.sort((a, b) => b.addedAt - a.addedAt).slice(0, MAX_ITEMS));
  return true;
}
