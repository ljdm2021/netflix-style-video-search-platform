/** TMDB 图片 URL 拼装。path 为 null（无海报）时返回 null，由 UI 层决定占位 */

const IMAGE_BASE = "https://image.tmdb.org/t/p";

export type PosterSize = "w154" | "w185" | "w342" | "w500";
export type BackdropSize = "w780" | "w1280" | "original";

export function tmdbPosterUrl(
  path: string | null | undefined,
  size: PosterSize = "w342",
): string | null {
  if (!path) return null;
  return `${IMAGE_BASE}/${size}${path}`;
}

export function tmdbBackdropUrl(
  path: string | null | undefined,
  size: BackdropSize = "w780",
): string | null {
  if (!path) return null;
  return `${IMAGE_BASE}/${size}${path}`;
}
