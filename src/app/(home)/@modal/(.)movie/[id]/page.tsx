import { MovieDetail } from "@/components/detail/movie-detail";
import { DetailModal } from "@/components/detail/movie-detail-modal";
import { fetchMovieDetail } from "@/lib/tmdb/loaders";

/**
 * 拦截路由：(.)movie/[id]
 * 首页卡片软导航到 /movie/[id] 时在 @modal 槽位渲染模态，背景卡片流保留；
 * 直达或刷新该 URL 时不触发本文件，渲染独立详情页。
 */
export default async function InterceptedMovieModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await fetchMovieDetail(id);

  return (
    <DetailModal>
      <MovieDetail detail={detail} />
    </DetailModal>
  );
}
