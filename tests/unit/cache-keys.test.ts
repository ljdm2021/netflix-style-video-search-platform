import { describe, expect, it } from "vitest";
import { cacheKeys, mediaTags, REVALIDATE } from "../../src/lib/cache/keys";

describe("cacheKeys 缓存 key 工厂", () => {
  it("trending 按窗口生成独立 tag，小时级 revalidate", () => {
    expect(cacheKeys.trending("week")).toEqual({
      revalidate: REVALIDATE.HOUR,
      tags: ["trending:week"],
    });
    expect(cacheKeys.trending("day")!.tags).toEqual(["trending:day"]);
  });

  it("详情/演员表/相似共享影片组 tag（整组失效）+ 各自细 tag（精准失效）", () => {
    const movie = cacheKeys.movie(550);
    const credits = cacheKeys.movieCredits(550);
    const similar = cacheKeys.movieSimilar(550);
    expect(movie.tags).toEqual(["movie:550"]);
    expect(credits.tags).toContain("movie:550");
    expect(similar.tags).toContain("movie:550");
    expect(credits.tags).toContain("movie:550:credits");
    expect(similar.tags).toContain("movie:550:similar");
  });

  it("集合类端点 tag 拼写集中受控", () => {
    expect(cacheKeys.popularMovies()!.tags).toEqual(["movie-popular"]);
    expect(cacheKeys.popularTv()!.tags).toEqual(["tv-popular"]);
    expect(cacheKeys.topRatedMovies()!.revalidate).toBe(REVALIDATE.DAY);
  });

  it("mediaTags 返回整组 tag，供写后精准失效", () => {
    expect(mediaTags(550)).toEqual([
      "movie:550",
      "movie:550:credits",
      "movie:550:similar",
    ]);
  });
});
