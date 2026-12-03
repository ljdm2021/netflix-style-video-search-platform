"use client";

import { useEffect } from "react";
import { useFavoritesStore } from "@/stores/favorites-store";
import type { FavoriteRow } from "@/lib/dexie/db";

type FavoriteButtonProps = {
  item: Omit<FavoriteRow, "addedAt">;
};

/**
 * 收藏按钮：状态来自 Zustand store（内存投影），写操作双写 Dexie。
 * 多实例（模态/独立页）天然同步 —— 同一 store，无需再靠 CustomEvent 广播。
 */
export function FavoriteButton({ item }: FavoriteButtonProps) {
  const items = useFavoritesStore((state) => state.items);
  const hydrate = useFavoritesStore((state) => state.hydrate);
  const toggle = useFavoritesStore((state) => state.toggle);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const active = items.some((row) => row.id === item.id);

  return (
    <button
      type="button"
      onClick={() => void toggle(item)}
      aria-pressed={active}
      className={`rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
        active
          ? "border-accent bg-accent text-white hover:bg-accent-hover"
          : "border-line text-secondary hover:border-secondary hover:text-primary"
      }`}
    >
      {active ? "已收藏" : "收藏"}
    </button>
  );
}
