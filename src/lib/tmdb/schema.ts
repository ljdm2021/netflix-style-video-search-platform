import { z } from "zod";

/**
 * TMDB 响应 schema —— 只声明项目实际消费的字段。
 * 第三方 API 属于系统边界：运行时校验一次，内部代码即可信任数据。
 * 多余字段会被 zod object 默认剥离，防止响应膨胀扩散到 UI 层。
 */

const nullablePath = z.string().nullable();

export const mediaSummarySchema = z.object({
  id: z.number(),
  media_type: z.enum(["movie", "tv"]).optional(),
  title: z.string().optional(),
  name: z.string().optional(),
  overview: z.string().catch(""),
  poster_path: nullablePath.optional().catch(null),
  backdrop_path: nullablePath.optional(),
  vote_average: z.number().catch(0),
  release_date: z.string().optional(),
  first_air_date: z.string().optional(),
});

export type MediaSummary = z.infer<typeof mediaSummarySchema>;

export const pagedResponseSchema = z.object({
  page: z.number().catch(1),
  // 容错策略：单条畸形数据剔除，而不是让整组结果降级为空数组
  results: z
    .array(z.unknown())
    .default([])
    .transform((items) =>
      items.flatMap((item) => {
        const parsed = mediaSummarySchema.safeParse(item);
        return parsed.success ? [parsed.data] : [];
      }),
    ),
  total_pages: z.number().catch(1),
});

export type PagedResponse<T extends MediaSummary = MediaSummary> = {
  page: number;
  results: T[];
  total_pages: number;
};

export const genreSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export const movieDetailSchema = mediaSummarySchema.extend({
  tagline: z.string().optional().catch(""),
  runtime: z.number().nullable().optional(),
  status: z.string().optional(),
  vote_count: z.number().catch(0),
  genres: z.array(genreSchema).catch([]),
});

export type MovieDetail = z.infer<typeof movieDetailSchema>;

export const castMemberSchema = z.object({
  id: z.number(),
  name: z.string(),
  character: z.string().optional().catch(""),
  profile_path: nullablePath.optional().catch(null),
});

export type CastMember = z.infer<typeof castMemberSchema>;

export const creditsSchema = z.object({
  cast: z.array(castMemberSchema).catch([]),
});

export type Credits = z.infer<typeof creditsSchema>;

/** trending 接口的条目没有 title/name 之一为空的保证，这里给出统一取名的工具 */
export function mediaDisplayName(media: MediaSummary): string {
  return media.title ?? media.name ?? "未知标题";
}

export function mediaReleaseYear(media: MediaSummary): string {
  const date = media.release_date ?? media.first_air_date ?? "";
  return date.slice(0, 4);
}
