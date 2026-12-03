"use client";

import { useEffect, useState } from "react";
import {
  FAVORITES_CHANGED_EVENT,
  isFavorite,
  toggleFavorite,
  type FavoriteItem,
} from "@/lib/favorites";

type FavoriteButtonProps = {
  item: Omit<FavoriteItem, "addedAt">;
};

/** 收藏按钮：监听全局事件保持多实例（模态/独立页）状态一致 */
export function FavoriteButton({ item }: FavoriteButtonProps) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const sync = () => setActive(isFavorite(item.id));
    sync();
    window.addEventListener(FAVORITES_CHANGED_EVENT, sync);
    return () => window.removeEventListener(FAVORITES_CHANGED_EVENT, sync);
  }, [item.id]);

  const onToggle = () => {
    setActive(toggleFavorite(item));
  };

  return (
    <button
      type="button"
      onClick={onToggle}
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
