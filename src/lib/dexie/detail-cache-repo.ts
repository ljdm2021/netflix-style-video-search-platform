import { db } from "./db";

/** 详情快照仓库：详情页挂载时写入，离线时供收藏页浏览已缓存条目 */

export async function putDetailCache(
  detail: import("@/lib/tmdb/schema").MovieDetail,
): Promise<void> {
  await db.detailCache.put({ id: detail.id, detail, cachedAt: Date.now() });
}

export async function listDetailCache() {
  return db.detailCache.orderBy("cachedAt").reverse().toArray();
}

export async function getDetailCache(id: number) {
  return db.detailCache.get(id);
}
