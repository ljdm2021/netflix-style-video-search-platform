import "server-only";

import { notFound } from "next/navigation";
import { TmdbError } from "./client";
import { getMovieDetail } from "./endpoints";
import type { MovieDetail } from "./schema";

/** 详情页统一加载器：非法 id 与 404 归一为 not-found 页，其余错误向上抛给 error boundary */

export async function fetchMovieDetail(idParam: string): Promise<MovieDetail> {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }
  try {
    return await getMovieDetail(id);
  } catch (error) {
    if (error instanceof TmdbError && error.status === 404) {
      notFound();
    }
    throw error;
  }
}
