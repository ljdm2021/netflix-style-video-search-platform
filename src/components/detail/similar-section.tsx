"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchSimilarMoviesClient } from "@/lib/tmdb/client-api";
import { CardRow } from "@/components/card/card-row";
import { CardRowSkeleton } from "@/components/ui/skeletons";
import { STALE_TIME } from "@/app/providers";

/**
 * 相似推荐分区（L2 改造）：同 演员表，命中 10min 内存缓存后往返零请求。
 */
export function SimilarSection({ movieId }: { movieId: number }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["movie", movieId, "similar"],
    queryFn: () => fetchSimilarMoviesClient(movieId),
    staleTime: STALE_TIME.DETAIL,
  });

  if (isLoading) return <CardRowSkeleton title="更多相似" />;
  if (error) return null;

  const items = (data?.results ?? []).slice(0, 18);
  if (items.length === 0) return null;

  return <CardRow title="更多相似" items={items} />;
}
