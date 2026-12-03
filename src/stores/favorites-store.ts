"use client";

import { create } from "zustand";
import { db, type FavoriteRow } from "@/lib/dexie/db";
import {
  addFavorite,
  clearFavorites,
  listFavorites,
  migrateFromLocalStorage,
  removeFavorite,
  seedFavorites,
} from "@/lib/dexie/favorites-repo";

/**
 * 收藏 Zustand store：内存态（组件即时响应），Dexie 为持久态（刷新不丢）。
 * 写操作 = 先写 Dexie 再回读刷新 store（单一数据源是 Dexie，store 只是投影），
 * 避免内存/磁盘两份状态各自演化的分歧 bug。
 */

type FavoritesState = {
  items: FavoriteRow[];
  /** 首次 hydrate 完成前组件渲染 loading，防止"空收藏"误闪 */
  hydrated: boolean;
  hydrate: () => Promise<void>;
  toggle: (item: Omit<FavoriteRow, "addedAt">) => Promise<void>;
  remove: (id: number) => Promise<void>;
  clear: () => Promise<void>;
  seed: (n: number) => Promise<void>;
};

let hydratePromise: Promise<void> | null = null;

export const useFavoritesStore = create<FavoritesState>((set) => ({
  items: [],
  hydrated: false,

  hydrate: async () => {
    // 并发调用合并为一次（模态按钮 + 独立页按钮 + 收藏页同时挂载）
    hydratePromise ??= (async () => {
      await migrateFromLocalStorage();
      const items = await listFavorites();
      set({ items, hydrated: true });
    })();
    await hydratePromise;
  },

  toggle: async (item) => {
    const exists = (await db.favorites.get(item.id)) !== undefined;
    if (exists) {
      await removeFavorite(item.id);
    } else {
      await addFavorite(item);
    }
    set({ items: await listFavorites() });
  },

  remove: async (id) => {
    await removeFavorite(id);
    set({ items: await listFavorites() });
  },

  clear: async () => {
    await clearFavorites();
    set({ items: [] });
  },

  seed: async (n) => {
    await seedFavorites(n);
    set({ items: await listFavorites() });
  },
}));
