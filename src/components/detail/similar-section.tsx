import { CardRow } from "@/components/card/card-row";
import { getSimilarMovies } from "@/lib/tmdb/endpoints";

/** 相似推荐 async 分区：复用 CardRow，由页面层 Suspense 包裹最后流式返回 */
export async function SimilarSection({ movieId }: { movieId: number }) {
  const similar = await getSimilarMovies(movieId);
  const items = similar.results.slice(0, 18);
  if (items.length === 0) return null;

  return <CardRow title="更多相似" items={items} />;
}
