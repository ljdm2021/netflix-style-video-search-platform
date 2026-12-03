"use client";

import { useRef } from "react";
import { MovieCard } from "./movie-card";
import type { MediaSummary } from "@/lib/tmdb/schema";

type CardRowProps = {
  title: string;
  items: MediaSummary[];
};

/**
 * 双形态卡片流：
 * - 移动端（<768px）：单列纵向流，卡片全宽
 * - 桌面端：横向滚动卡片流（scroll-snap + 平滑翻页 + 隐藏滚动条）
 * hover 放大/让位动画见 globals.css 的 .nf-card-*（纯 CSS，合成器线程执行不触发重排）
 */
export function CardRow({ title, items }: CardRowProps) {
  const listRef = useRef<HTMLUListElement>(null);

  const scrollByPage = (direction: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    list.scrollBy({ left: direction * list.clientWidth * 0.9, behavior: "smooth" });
  };

  if (items.length === 0) return null;

  return (
    <section className="nf-card-row group/row relative py-6">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>

      {/* 翻页按钮自带边缘渐隐（gradient 背景），桌面端 hover 行时出现 */}
      <button
        type="button"
        aria-label={`向左翻页：${title}`}
        onClick={() => scrollByPage(-1)}
        className="absolute top-1/2 -left-4 z-20 hidden h-32 w-12 -translate-y-1/2 items-center justify-center rounded-card bg-gradient-to-r from-base via-base/70 to-transparent text-3xl text-secondary opacity-0 transition-opacity duration-200 group-hover/row:opacity-100 hover:text-primary md:flex"
      >
        ‹
      </button>
      <button
        type="button"
        aria-label={`向右翻页：${title}`}
        onClick={() => scrollByPage(1)}
        className="absolute top-1/2 -right-4 z-20 hidden h-32 w-12 -translate-y-1/2 items-center justify-center rounded-card bg-gradient-to-l from-base via-base/70 to-transparent text-3xl text-secondary opacity-0 transition-opacity duration-200 group-hover/row:opacity-100 hover:text-primary md:flex"
      >
        ›
      </button>

      <ul
        ref={listRef}
        className="scrollbar-hide flex flex-col gap-5 md:snap-x md:flex-row md:gap-3 md:overflow-x-auto md:py-4"
      >
        {items.map((item, index) => (
          <li
            key={`${item.media_type ?? "movie"}-${item.id}`}
            className="nf-card-item w-full shrink-0 md:w-[170px] md:snap-start"
          >
            <MovieCard media={item} priority={index < 4} />
          </li>
        ))}
      </ul>
    </section>
  );
}
