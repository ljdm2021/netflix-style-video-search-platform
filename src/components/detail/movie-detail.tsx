import { DetailHeader } from "./detail-header";
import { CastSection } from "./cast-section";
import { SimilarSection } from "./similar-section";
import { DetailCacheWriter } from "./detail-cache-writer";
import type { MovieDetail } from "@/lib/tmdb/schema";

/**
 * 详情页组合（独立页与拦截模态共用）：
 * 头部信息随 RSC 直出；演员表与相似推荐为 L2 客户端缓存分区
 * （TanStack Query，staleTime 10min），各分区自管加载态骨架，防 CLS。
 * DetailCacheWriter 把详情快照写入 IndexedDB（L3 离线浏览）。
 */
export function MovieDetail({ detail }: { detail: MovieDetail }) {
  return (
    <div className="flex flex-col gap-8 py-6">
      <DetailCacheWriter detail={detail} />
      <DetailHeader detail={detail} />
      <CastSection movieId={detail.id} />
      <SimilarSection movieId={detail.id} />
    </div>
  );
}
