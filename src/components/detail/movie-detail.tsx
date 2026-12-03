import { Suspense } from "react";
import { DetailHeader } from "./detail-header";
import { CastSection } from "./cast-section";
import { SimilarSection } from "./similar-section";
import { CardRowSkeleton, CastSkeleton } from "@/components/ui/skeletons";
import type { MovieDetail } from "@/lib/tmdb/schema";

/**
 * 详情页组合（独立页与拦截模态共用）：
 * 头部信息随 RSC 直出 → 演员表 → 相似推荐依次流式补充。
 * 骨架尺寸与真实内容一致，流式补入时不产生布局位移。
 */
export function MovieDetail({ detail }: { detail: MovieDetail }) {
  return (
    <div className="flex flex-col gap-8 py-6">
      <DetailHeader detail={detail} />
      <Suspense fallback={<CastSkeleton />}>
        <CastSection movieId={detail.id} />
      </Suspense>
      <Suspense fallback={<CardRowSkeleton title="更多相似" />}>
        <SimilarSection movieId={detail.id} />
      </Suspense>
    </div>
  );
}
