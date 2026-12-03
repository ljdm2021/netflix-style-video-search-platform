"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Virtuoso } from "react-virtuoso";
import { useFavoritesStore } from "@/stores/favorites-store";
import { listDetailCache } from "@/lib/dexie/detail-cache-repo";
import { tmdbPosterUrl } from "@/lib/tmdb/images";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchSkeleton } from "@/components/ui/skeletons";
import type { DetailCacheRow } from "@/lib/dexie/db";

/**
 * 收藏页（L3）：数据从 Dexie 经 Zustand store 投影，DevTools Offline 下完整可用。
 * 列表接 react-virtuoso 虚拟化 —— 只渲染视口内节点，1000+ 条滚动帧率与 10 条一致。
 * ?seed=1000（开发用，读 location 而非 useSearchParams 以兼容静态预渲染）注入压测数据。
 */
export default function FavoritesPage() {
  const items = useFavoritesStore((state) => state.items);
  const hydrated = useFavoritesStore((state) => state.hydrated);
  const hydrate = useFavoritesStore((state) => state.hydrate);
  const remove = useFavoritesStore((state) => state.remove);
  const clear = useFavoritesStore((state) => state.clear);
  const seed = useFavoritesStore((state) => state.seed);
  const [snapshots, setSnapshots] = useState<DetailCacheRow[]>([]);

  useEffect(() => {
    void hydrate();
    void listDetailCache().then(setSnapshots);
  }, [hydrate]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const n = Number(params.get("seed"));
    if (Number.isInteger(n) && n > 0 && n <= 5000) {
      void seed(n);
    }
  }, [seed]);

  if (!hydrated) {
    return (
      <div className="py-6 pb-16">
        <h1 className="mb-6 text-lg font-semibold">我的收藏</h1>
        <SearchSkeleton />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="还没有收藏"
        description="在详情页点击「收藏」，影片会保存在本地（IndexedDB），离线也能浏览。"
        action={
          <Link
            href="/"
            className="rounded-sm bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            去发现影片
          </Link>
        }
      />
    );
  }

  return (
    <div className="py-6 pb-16">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">
          我的收藏
          <span className="ml-2 text-sm font-normal text-muted">{items.length} 部</span>
        </h1>
        <button
          type="button"
          onClick={() => void clear()}
          className="cursor-pointer text-sm text-muted transition-colors hover:text-accent"
        >
          清空收藏
        </button>
      </div>

      {/* 虚拟化列表：容器定高，视口外节点不进 DOM */}
      <div className="h-[calc(100vh-18rem)] min-h-72">
        <Virtuoso
          data={items}
          itemContent={(_, row) => (
            <FavoriteRowItem row={row} onRemove={() => void remove(row.id)} />
          )}
          style={{ height: "100%" }}
        />
      </div>

      {snapshots.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-3 text-base font-semibold">
            离线可看的详情快照
            <span className="ml-2 text-sm font-normal text-muted">
              {snapshots.length} 条（IndexedDB）
            </span>
          </h2>
          <ul className="scrollbar-hide flex gap-4 overflow-x-auto pb-2">
            {snapshots.map(({ detail, id }) => {
              const poster = tmdbPosterUrl(detail.poster_path, "w185");
              return (
                <li key={id} className="w-28 shrink-0">
                  <Link href={`/movie/${id}`} className="group block">
                    <div className="relative aspect-[2/3] w-28 overflow-hidden rounded-card bg-surface shadow-card">
                      {poster ? (
                        <Image
                          src={poster}
                          alt={detail.title ?? ""}
                          fill
                          sizes="112px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center p-2 text-center text-xs text-muted">
                          {detail.title}
                        </div>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function FavoriteRowItem({
  row,
  onRemove,
}: {
  row: {
    id: number;
    title: string;
    posterPath: string | null;
    releaseYear: string;
    voteAverage: number;
    addedAt: number;
  };
  onRemove: () => void;
}) {
  const poster = tmdbPosterUrl(row.posterPath, "w154");
  return (
    <div className="flex items-center gap-4 border-b border-line py-3">
      <Link href={`/movie/${row.id}`} className="shrink-0">
        <div className="relative aspect-[2/3] w-14 overflow-hidden rounded-sm bg-surface">
          {poster ? (
            <Image src={poster} alt="" fill sizes="56px" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center px-1 text-center text-[10px] leading-tight text-muted">
              {row.title}
            </div>
          )}
        </div>
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          href={`/movie/${row.id}`}
          className="block truncate text-sm font-medium hover:text-accent"
        >
          {row.title}
        </Link>
        <div className="mt-0.5 text-xs text-muted">
          {row.releaseYear || "未知年份"} · ★ {row.voteAverage.toFixed(1)}
        </div>
      </div>
      <span className="shrink-0 text-xs text-muted">
        {new Date(row.addedAt).toLocaleDateString("zh-CN")}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`移除收藏 ${row.title}`}
        className="shrink-0 cursor-pointer px-2 text-muted transition-colors hover:text-accent"
      >
        ✕
      </button>
    </div>
  );
}
