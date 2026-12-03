import { describe, expect, it } from "vitest";
import {
  mediaDisplayName,
  mediaReleaseYear,
  mediaSummarySchema,
  movieDetailSchema,
  pagedResponseSchema,
} from "../../src/lib/tmdb/schema";

describe("mediaSummarySchema", () => {
  it("解析合法响应并剥离未知字段", () => {
    const data = mediaSummarySchema.parse({
      id: 27205,
      title: "Inception",
      overview: "Cobb Steals Information",
      poster_path: "/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
      vote_average: 8.4,
      release_date: "2010-07-16",
      adult: false,
      popularity: 100.5,
    });
    expect(mediaDisplayName(data)).toBe("Inception");
    expect(mediaReleaseYear(data)).toBe("2010");
    expect(Object.keys(data)).not.toContain("popularity");
  });

  it("剧集条目用 name 作为标题，缺失 overview 容错为空串", () => {
    const tv = mediaSummarySchema.parse({ id: 1, name: "Dark" });
    expect(mediaDisplayName(tv)).toBe("Dark");
    expect(tv.overview).toBe("");
  });

  it("poster_path 为 null 时不抛错", () => {
    const media = mediaSummarySchema.parse({ id: 3, title: "X", poster_path: null });
    expect(media.poster_path).toBeNull();
  });
});

describe("pagedResponseSchema", () => {
  it("解析分页结构", () => {
    const data = pagedResponseSchema.parse({
      page: 1,
      total_pages: 500,
      results: [
        { id: 1, title: "A", poster_path: null },
        { id: 2, title: "B", vote_average: 7 },
      ],
    });
    expect(data.results).toHaveLength(2);
    expect(data.total_pages).toBe(500);
  });

  it("results 中条目畸形时整体不崩，剔除异常项", () => {
    const data = pagedResponseSchema.parse({
      page: 1,
      total_pages: 1,
      results: [{ id: 1, title: "Good" }, "broken-item"],
    });
    expect(data.results).toHaveLength(1);
  });
});

describe("movieDetailSchema", () => {
  it("解析详情：genres、runtime 可为 null", () => {
    const detail = movieDetailSchema.parse({
      id: 27205,
      title: "Inception",
      runtime: 148,
      vote_count: 34_000,
      genres: [
        { id: 28, name: "动作" },
        { id: 878, name: "科幻" },
      ],
    });
    expect(detail.genres.map((g) => g.name)).toEqual(["动作", "科幻"]);
    expect(detail.runtime).toBe(148);
  });
});
