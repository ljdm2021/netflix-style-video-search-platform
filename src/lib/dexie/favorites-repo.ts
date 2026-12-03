import { db, type FavoriteRow } from "./db";

/**
 * 收藏仓库：Dexie 读写的唯一收口（原 localStorage 简版的接替者）。
 * 含 M2 → M4 的 localStorage 数据一次性迁移。
 */

const LEGACY_STORAGE_KEY = "netflex:favorites";
const MAX_ITEMS = 200;

function isFavoriteRow(value: unknown): value is FavoriteRow {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as FavoriteRow).id === "number"
  );
}

export async function listFavorites(): Promise<FavoriteRow[]> {
  // addedAt 索引倒序 = 最新在前
  return db.favorites.orderBy("addedAt").reverse().toArray();
}

export async function addFavorite(item: Omit<FavoriteRow, "addedAt">): Promise<void> {
  await db.favorites.put({ ...item, addedAt: Date.now() });
  // 超出上限时按加入时间淘汰最旧的
  const count = await db.favorites.count();
  if (count > MAX_ITEMS) {
    const stale = await db.favorites
      .orderBy("addedAt")
      .limit(count - MAX_ITEMS)
      .toArray();
    await db.favorites.bulkDelete(stale.map((row) => row.id));
  }
}

export async function removeFavorite(id: number): Promise<void> {
  await db.favorites.delete(id);
}

/** M2 localStorage 数据一次性迁移：合并进 Dexie 后清掉旧 key（幂等） */
export async function migrateFromLocalStorage(): Promise<void> {
  if (typeof window === "undefined") return;
  const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
  if (!raw) return;
  window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const rows = parsed.filter(isFavoriteRow).map((row) => ({
      ...row,
      addedAt: typeof row.addedAt === "number" ? row.addedAt : Date.now(),
    }));
    if (rows.length > 0) {
      await db.favorites.bulkPut(rows);
    }
  } catch {
    // 损坏的旧数据直接丢弃，迁移本身就是清理动作
  }
}

/** 压测工具：制造 n 条模拟收藏（验证虚拟化列表的滚动性能） */
export async function seedFavorites(n: number): Promise<void> {
  const now = Date.now();
  const rows: FavoriteRow[] = Array.from({ length: n }, (_, i) => ({
    id: 9_000_000 + i,
    title: `压测影片 #${i + 1}`,
    posterPath: null,
    releaseYear: String(1950 + (i % 76)),
    voteAverage: Number(((i % 100) / 10).toFixed(1)),
    addedAt: now + i,
  }));
  await db.favorites.bulkPut(rows);
}

export async function clearFavorites(): Promise<void> {
  await db.favorites.clear();
}
