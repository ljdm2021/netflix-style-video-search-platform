/**
 * 缓存 key 工厂（L1 服务端缓存的唯一声明处）。
 * revalidate 时长与 tags 只在这里出现，endpoints / 代理路由统一消费，
 * 杜绝"同一资源两处裸字符串拼写不一致"的隐蔽 bug。
 *
 * tag 命名约定：
 * - 资源组 tag：`movie:${id}`（详情/演员表/相似推荐共享，用于整组失效）
 * - 资源细 tag：`movie:${id}:credits` 等（用于单资源精准失效）
 * - 集合 tag：`movie-popular` / `trending:week` 等
 *
 * search 不进服务端缓存：搜索词离散、时效敏感，缓存交给 L2（TanStack Query，
 * staleTime 0 只做在途去重）。
 */

export const REVALIDATE = {
  /** 小时级数据：trending / popular */
  HOUR: 3600,
  /** 天级数据：详情 / 演员表 / 相似 / top rated */
  DAY: 86_400,
} as const;

export type FetchCacheOptions = { revalidate: number; tags: string[] };

export const cacheKeys = {
  trending: (window: "day" | "week"): FetchCacheOptions => ({
    revalidate: REVALIDATE.HOUR,
    tags: [`trending:${window}`],
  }),
  movie: (id: number): FetchCacheOptions => ({
    revalidate: REVALIDATE.DAY,
    tags: [`movie:${id}`],
  }),
  movieCredits: (id: number): FetchCacheOptions => ({
    revalidate: REVALIDATE.DAY,
    tags: [`movie:${id}`, `movie:${id}:credits`],
  }),
  movieSimilar: (id: number): FetchCacheOptions => ({
    revalidate: REVALIDATE.DAY,
    tags: [`movie:${id}`, `movie:${id}:similar`],
  }),
  popularMovies: (): FetchCacheOptions => ({
    revalidate: REVALIDATE.HOUR,
    tags: ["movie-popular"],
  }),
  popularTv: (): FetchCacheOptions => ({
    revalidate: REVALIDATE.HOUR,
    tags: ["tv-popular"],
  }),
  topRatedMovies: (): FetchCacheOptions => ({
    revalidate: REVALIDATE.DAY,
    tags: ["movie-top-rated"],
  }),
};

/** 某部影片的全部关联 tag：写后精准失效入口 —— revalidateTags(mediaTags(id)) */
export function mediaTags(id: number): string[] {
  return [`movie:${id}`, `movie:${id}:credits`, `movie:${id}:similar`];
}
