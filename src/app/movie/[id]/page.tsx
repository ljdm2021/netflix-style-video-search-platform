import type { Metadata } from "next";
import { MovieDetail } from "@/components/detail/movie-detail";
import { fetchMovieDetail } from "@/lib/tmdb/loaders";
import { tmdbBackdropUrl } from "@/lib/tmdb/images";
import { mediaDisplayName } from "@/lib/tmdb/schema";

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

  return <MovieDetail detail={detail} />;
}
