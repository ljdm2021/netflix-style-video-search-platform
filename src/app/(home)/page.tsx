import Link from "next/link";
import { CardRow } from "@/components/card/card-row";
import { ErrorState } from "@/components/ui/error-state";
import {
  getPopularMovies,
  getPopularTv,
  getTopRatedMovies,
  getTrending,
} from "@/lib/tmdb/endpoints";
import type { MediaSummary } from "@/lib/tmdb/schema";

/**
 * 首页四条流并行取数：allSettled 容错，单条流失败不影响其余。
 * 每条流独立 revalidate 标签（L1 服务端缓存，M4 精细化）。
 *
 * force-dynamic：首页不走构建期静态快照（上游 fetch cache 仍命中，性能无损）。
 * 若做构建期静态化，无 Key 环境的构建（CI/E2E）会把错误态定格进快照。
 */
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [trending, popularMovies, popularTv, topRated] = await Promise.allSettled([
    getTrending("week"),
    getPopularMovies(),
    getPopularTv(),
    getTopRatedMovies(),
  ]);

  const fulfilled = (result: PromiseSettledResult<{ results: MediaSummary[] }>) =>
    result.status === "fulfilled" ? result.value.results.slice(0, 18) : [];

  const trendingItems = fulfilled(trending);
  const popularMovieItems = fulfilled(popularMovies);
  const popularTvItems = fulfilled(popularTv).map((item): MediaSummary => ({
    ...item,
    media_type: "tv",
  }));
  const topRatedItems = fulfilled(topRated);

  if (
    trending.status === "rejected" &&
    popularMovies.status === "rejected" &&
    popularTv.status === "rejected" &&
    topRated.status === "rejected"
  ) {
    const reason =
      trending.reason instanceof Error ? trending.reason.message : "未知错误";
    return (
      <ErrorState
        title="内容加载失败"
        description={reason}
        action={
          <Link
            href="/"
            className="rounded-sm bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            刷新重试
          </Link>
        }
      />
    );
  }

  return (
    <div className="py-4 pb-16">
      <CardRow title="本周热门" items={trendingItems} />
      <CardRow title="热门电影" items={popularMovieItems} />
      <CardRow title="热门剧集" items={popularTvItems} />
      <CardRow title="高分经典" items={topRatedItems} />
    </div>
  );
}
