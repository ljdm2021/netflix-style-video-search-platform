import type { MetadataRoute } from "next";
import { getPopularMovies, getTopRatedMovies, getTrending } from "@/lib/tmdb/endpoints";
import type { MediaSummary } from "@/lib/tmdb/schema";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * sitemap（Day 45~46）：构建期抓热门影片拼到 ~500 条（务实折中，全量 prerender 会爆构建）。
 * 取数失败（如本地无 TMDB_API_KEY）时降级为仅静态路由 —— sitemap 缺影片条目不能炸构建。
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    "",
    "/favorites",
    "/search",
    "/offline",
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.5,
  }));

  const requests = [
    ...Array.from({ length: 5 }, (_, i) => () => getTrending("week", i + 1)),
    ...Array.from({ length: 5 }, (_, i) => () => getPopularMovies(i + 1)),
    ...Array.from({ length: 15 }, (_, i) => () => getTopRatedMovies(i + 1)),
  ];

  const settled = await Promise.allSettled(requests.map((request) => request()));
  const seen = new Set<number>();
  const movieEntries: MetadataRoute.Sitemap = [];

  for (const result of settled) {
    if (result.status !== "fulfilled") continue;
    for (const media of result.value.results as MediaSummary[]) {
      // 只收录 movie（tv 无独立详情页，落 404 会被 Search Console 记软链错误）
      if (media.media_type === "tv" || seen.has(media.id)) continue;
      seen.add(media.id);
      if (movieEntries.length >= 500) break;
      movieEntries.push({
        url: `${SITE_URL}/movie/${media.id}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  return [...staticEntries, ...movieEntries];
}
