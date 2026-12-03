"use client";

import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { fetchMovieCreditsClient } from "@/lib/tmdb/client-api";
import { tmdbPosterUrl } from "@/lib/tmdb/images";
import { CastSkeleton } from "@/components/ui/skeletons";
import { STALE_TIME } from "@/app/providers";

/**
 * 演员表分区（L2 改造）：RSC 流式 → TanStack Query。
 * 详情页 ↔ 首页往返时命中 staleTime 10min 的内存缓存，零请求秒开；
 * 首次进入由 useQuery 的在途去重兜底。加载态骨架尺寸与内容一致防 CLS。
 */
export function CastSection({ movieId }: { movieId: number }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["movie", movieId, "credits"],
    queryFn: () => fetchMovieCreditsClient(movieId),
    staleTime: STALE_TIME.DETAIL,
  });

  if (isLoading) {
    return (
      <section className="rounded-lg bg-surface p-5 shadow-card md:p-8">
        <CastSkeleton />
      </section>
    );
  }
  if (error) {
    return (
      <div className="rounded-lg bg-surface p-5 text-sm text-secondary shadow-card md:p-8">
        演员表加载失败，请稍后重试
      </div>
    );
  }

  const cast = (data?.cast ?? []).slice(0, 18);
  if (cast.length === 0) return null;

  return (
    <section className="rounded-lg bg-surface p-5 shadow-card md:p-8">
      <h2 className="mb-4 text-lg font-semibold">演员表</h2>
      <ul className="scrollbar-hide flex gap-4 overflow-x-auto">
        {cast.map((member, index) => {
          const profile = tmdbPosterUrl(member.profile_path, "w185");
          return (
            <li key={`${member.id}-${index}`} className="w-24 shrink-0 text-center">
              <div className="relative mx-auto aspect-square w-24 overflow-hidden rounded-full bg-elevated">
                {profile ? (
                  <Image
                    src={profile}
                    alt={member.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xl text-muted">
                    {member.name.slice(0, 1)}
                  </div>
                )}
              </div>
              <div className="mt-2 truncate text-sm" title={member.name}>
                {member.name}
              </div>
              <div className="truncate text-xs text-muted" title={member.character}>
                {member.character}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
