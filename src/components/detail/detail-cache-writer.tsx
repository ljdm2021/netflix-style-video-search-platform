"use client";

import { useEffect } from "react";
import { putDetailCache } from "@/lib/dexie/detail-cache-repo";
import type { MovieDetail } from "@/lib/tmdb/schema";

/** 详情快照写入器（L3）：详情页挂载即缓存到 IndexedDB，支撑离线浏览。零 UI。 */
export function DetailCacheWriter({ detail }: { detail: MovieDetail }) {
  useEffect(() => {
    void putDetailCache(detail);
  }, [detail]);
  return null;
}
