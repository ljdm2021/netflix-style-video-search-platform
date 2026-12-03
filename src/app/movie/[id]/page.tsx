import type { Metadata } from "next";
import { MovieDetail } from "@/components/detail/movie-detail";
import { fetchMovieDetail } from "@/lib/tmdb/loaders";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/tmdb/images";
import { mediaDisplayName, type MovieDetail as MovieDetailData } from "@/lib/tmdb/schema";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const detail = await fetchMovieDetail(id);
  const title = mediaDisplayName(detail);
  const backdrop = tmdbBackdropUrl(detail.backdrop_path, "w780");

  return {
    title: `${title} —— Netflex`,
    description: detail.overview.slice(0, 150) || `${title} 的剧情简介`,
    openGraph: backdrop ? { images: [backdrop] } : undefined,
  };
}

export default async function MoviePage({ params }: PageProps) {
  const { id } = await params;
  const detail = await fetchMovieDetail(id);

  return (
    <>
      <VideoObjectJsonLd detail={detail} />
      <MovieDetail detail={detail} />
    </>
  );
}

/**
 * JSON-LD VideoObject 结构化数据（Day 45~46）：
 * 让评分星星出现在搜索引擎富摘要里（Rich Results）。
 * 纯数据标注换 CTR；字段全部来自 RSC 已取的 detail，零额外请求。
 */
function VideoObjectJsonLd({ detail }: { detail: MovieDetailData }) {
  const poster = tmdbPosterUrl(detail.poster_path, "w500");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: mediaDisplayName(detail),
    description: detail.overview || `${mediaDisplayName(detail)} 的剧情简介`,
    ...(poster ? { thumbnailUrl: [poster] } : {}),
    ...(detail.release_date ? { uploadDate: detail.release_date } : {}),
    ...(detail.vote_count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: detail.vote_average.toFixed(1),
            ratingCount: detail.vote_count,
            bestRating: 10,
            worstRating: 0,
          },
        }
      : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
