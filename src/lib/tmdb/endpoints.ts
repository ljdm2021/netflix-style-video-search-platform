import "server-only";

import {
  creditsSchema,
  movieDetailSchema,
  pagedResponseSchema,
  type Credits,
  type MovieDetail,
} from "./schema";
import { tmdbFetch } from "./client";
import { cacheKeys } from "@/lib/cache/keys";

/**
 * 类型化的端点封装。缓存策略（revalidate / tags）统一从缓存 key 工厂读取，
 * 本文件不再出现任何裸字符串 tag —— L1 服务端缓存的声明只有 cacheKeys 一处。
 */

export function getTrending(window: "day" | "week" = "week", page = 1) {
  return tmdbFetch(
    `trending/all/${window}`,
    pagedResponseSchema,
    { page },
    cacheKeys.trending(window),
  );
}

export function getMovieDetail(id: number) {
  return tmdbFetch(`movie/${id}`, movieDetailSchema, {}, cacheKeys.movie(id));
}

export function getMovieCredits(id: number) {
  return tmdbFetch(`movie/${id}/credits`, creditsSchema, {}, cacheKeys.movieCredits(id));
}

/** 搜索不进服务端缓存（策略见 cacheKeys 模块注释） */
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
    cacheKeys.movieSimilar(id),
  );
}

export function getPopularMovies(page = 1) {
  return tmdbFetch(
    "movie/popular",
    pagedResponseSchema,
    { page },
    cacheKeys.popularMovies(),
  );
}

export function getPopularTv(page = 1) {
  return tmdbFetch("tv/popular", pagedResponseSchema, { page }, cacheKeys.popularTv());
}

export function getTopRatedMovies(page = 1) {
  return tmdbFetch(
    "movie/top_rated",
    pagedResponseSchema,
    { page },
    cacheKeys.topRatedMovies(),
  );
}

export type { MovieDetail, Credits };
