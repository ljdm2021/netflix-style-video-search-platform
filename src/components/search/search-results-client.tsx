"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchSearchPageClient } from "@/lib/tmdb/client-api";
import { MovieCard, CARD_SIZES_GRID } from "@/components/card/movie-card";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import type { PagedResponse } from "@/lib/tmdb/schema";

type SearchResultsClientProps = {
  query: string;
  /** RSC 服务端预取的第一页（SSR 直出首屏，客户端从第 2 页续滚） */
  initialData: PagedResponse;
};

/**
 * 搜索结果无限滚动（L2 + 哨兵）：
 * - useInfiniteQuery 管分页状态与在途去重，staleTime 0（搜索结果不缓存）
 * - refetchOnMount 关闭：第一页由服务端直出，避免挂载时重复请求
 * - IntersectionObserver 哨兵提前 400px 预取下一页
 */
export function SearchResultsClient({ query, initialData }: SearchResultsClientProps) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, error } =
    useInfiniteQuery({
      queryKey: ["search", query],
      queryFn: ({ pageParam }) => fetchSearchPageClient(query, pageParam),
      initialPageParam: 1,
      getNextPageParam: (lastPage) =>
        lastPage.page < lastPage.total_pages ? lastPage.page + 1 : undefined,
      initialData: { pages: [initialData], pageParams: [1] },
      staleTime: 0,
      refetchOnMount: false,
    });

  const sentinelRef = useInfiniteScroll(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, hasNextPage && !isFetchingNextPage);

  // 多页合并后按 媒体类型+id 去重（TMDB 分页边界偶有重复条目）
  const seen = new Set<string>();
  const results = (data?.pages ?? [])
    .flatMap((page) => page.results)
    .filter((item) => {
      const key = `${item.media_type ?? "movie"}-${item.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {results.map((media, index) => (
          <li key={`${media.media_type ?? "movie"}-${media.id}`}>
            <MovieCard media={media} priority={index < 6} sizes={CARD_SIZES_GRID} />
          </li>
        ))}
      </ul>

      {/* 哨兵：进入视口（提前 400px）即触发下一页 */}
      <div ref={sentinelRef} aria-hidden className="h-px" />

      <div className="mt-8 text-center text-sm text-muted" aria-live="polite">
        {isFetchingNextPage
          ? "正在加载更多…"
          : hasNextPage
            ? "继续滚动加载更多结果"
            : error
              ? "加载更多失败，滚动可重试"
              : `已展示全部 ${results.length} 条结果`}
      </div>
    </>
  );
}
