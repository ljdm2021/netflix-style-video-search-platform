import Dexie, { type EntityTable } from "dexie";
import type { MovieDetail } from "@/lib/tmdb/schema";

/**
 * L3 本地持久层（IndexedDB / Dexie）：
 * - favorites：结构化、可增长、需索引查询的数据（localStorage 5MB 上限装不下）
 * - detailCache：详情快照，支撑离线浏览（M5 PWA 的地基）
 * Zustand 管内存态（store），Dexie 管持久态（repo），双写分工边界清晰。
 */

export type FavoriteRow = {
  id: number;
  title: string;
  posterPath: string | null;
  releaseYear: string;
  voteAverage: number;
  addedAt: number;
};

export type DetailCacheRow = {
  id: number;
  detail: MovieDetail;
  cachedAt: number;
};

export class NetflexDB extends Dexie {
  favorites!: EntityTable<FavoriteRow, "id">;
  detailCache!: EntityTable<DetailCacheRow, "id">;

  constructor() {
    super("netflex");
    this.version(1).stores({
      // 索引：按加入时间排序（主键 id 之外的第二个索引）
      favorites: "id, addedAt",
      detailCache: "id",
    });
  }
}

export const db = new NetflexDB();
