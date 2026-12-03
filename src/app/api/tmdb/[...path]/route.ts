import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { TmdbError, tmdbFetch } from "@/lib/tmdb/client";
import { creditsSchema, movieDetailSchema, pagedResponseSchema } from "@/lib/tmdb/schema";

/**
 * TMDB 服务端代理：
 * - API Key 只存在于服务端环境变量，前端 bundle 零暴露
 * - 路径白名单：只放行业务需要的端点，避免被当作开放代理滥用
 */

type RouteContext = { params: Promise<{ path: string[] }> };

const pathSchema = z.union([
  z.tuple([z.literal("trending"), z.literal("all"), z.enum(["day", "week"])]),
  z.tuple([z.literal("search"), z.literal("multi")]),
  z.tuple([z.literal("movie"), z.coerce.number()]),
  z.tuple([z.literal("movie"), z.coerce.number(), z.literal("credits")]),
  z.tuple([z.literal("movie"), z.coerce.number(), z.literal("similar")]),
]);

function errorResponse(error: unknown): NextResponse {
  const status = error instanceof TmdbError && error.status ? error.status : 502;
  const message = error instanceof Error ? error.message : "TMDB 请求失败";
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const parsed = pathSchema.safeParse(path);
  if (!parsed.success) {
    return NextResponse.json({ error: "不支持的 TMDB 端点" }, { status: 404 });
  }
  const segments = parsed.data;
  const page = request.nextUrl.searchParams.get("page") ?? 1;

  try {
    if (segments[0] === "trending") {
      const window = segments[2];
      const data = await tmdbFetch(
        `trending/all/${window}`,
        pagedResponseSchema,
        { page },
        { revalidate: 3600, tags: [`trending:${window}`] },
      );
      return NextResponse.json(data);
    }

    if (segments[0] === "search") {
      const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
      if (!query) {
        return NextResponse.json({ error: "缺少 q 查询参数" }, { status: 400 });
      }
      const data = await tmdbFetch("search/multi", pagedResponseSchema, {
        query,
        page,
        include_adult: false,
      });
      return NextResponse.json(data);
    }

    // segments[0] === "movie"
    const id = segments[1];
    const sub = segments[2];
    if (sub === "credits") {
      const data = await tmdbFetch(
        `movie/${id}/credits`,
        creditsSchema,
        {},
        { revalidate: 86_400, tags: [`movie:${id}`] },
      );
      return NextResponse.json(data);
    }
    if (sub === "similar") {
      const data = await tmdbFetch(
        `movie/${id}/similar`,
        pagedResponseSchema,
        { page },
        { revalidate: 86_400, tags: [`movie:${id}`] },
      );
      return NextResponse.json(data);
    }
    const data = await tmdbFetch(
      `movie/${id}`,
      movieDetailSchema,
      {},
      { revalidate: 86_400, tags: [`movie:${id}`] },
    );
    return NextResponse.json(data);
  } catch (error) {
    return errorResponse(error);
  }
}
