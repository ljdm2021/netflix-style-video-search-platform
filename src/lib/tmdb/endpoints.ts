import "server-only";

import {
  creditsSchema,
  movieDetailSchema,
  pagedResponseSchema,
  type Credits,
  type MovieDetail,
} from "./schema";
import { tmdbFetch } from "./client";

/**
 * 类型化的端点封装。缓存策略（revalidate / tags）在这里集中声明，
 * M4 阶段的三层缓存 L1 就建立在这几个 tags 之上。
 */

export function getTrending(window: "day" | "week" = "week", page = 1) {
  return tmdbFetch(
    `trending/all/${window}`,
    pagedResponseSchema,
    { page },
    { revalidate: 3600, tags: [`trending:${window}`] },
  );
}

export function getMovieDetail(id: number) {
  return tmdbFetch(
    `movie/${id}`,
    movieDetailSchema,
    {},
    { revalidate: 86_400, tags: [`movie:${id}`] },
  );
}

export function getMovieCredits(id: number) {
  return tmdbFetch(
    `movie/${id}/credits`,
    creditsSchema,
    {},
    { revalidate: 86_400, tags: [`movie:${id}`] },
  );
}

export function searchMulti(query: string, page = 1) {
  return tmdbFetch("search/multi", pagedResponseSchema, {
    query,
    page,
    include_adult: false,
  });
}

export function getSimilarMovies(id: number, page = 1) {
  return tmdbFetch(
    `movie/${id}/similar`,
    pagedResponseSchema,
    { page },
    { revalidate: 86_400, tags: [`movie:${id}`] },
  );
}

export function getPopularMovies(page = 1) {
  return tmdbFetch(
    "movie/popular",
    pagedResponseSchema,
    { page },
    { revalidate: 3600, tags: ["movie-popular"] },
  );
}

export function getPopularTv(page = 1) {
  return tmdbFetch(
    "tv/popular",
    pagedResponseSchema,
    { page },
    { revalidate: 3600, tags: ["tv-popular"] },
  );
}

export function getTopRatedMovies(page = 1) {
  return tmdbFetch(
    "movie/top_rated",
    pagedResponseSchema,
    { page },
    { revalidate: 86_400, tags: ["movie-top-rated"] },
  );
}

export type { MovieDetail, Credits };
