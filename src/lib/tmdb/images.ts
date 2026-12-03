/** TMDB 图片 URL 拼装。path 为 null（无海报）时返回 null，由 UI 层决定占位 */

const IMAGE_BASE = "https://image.tmdb.org/t/p";

export type PosterSize = "w154" | "w185" | "w342" | "w500";
export type BackdropSize = "w780" | "w1280" | "original";

/**
 * blur 占位：统一深色 shimmer（SVG data URI）。
 * 逐图动态 blur（取 w92 转 base64）需要每张图一次额外请求与编码开销，
 * 收益仅是占位色更接近原图；静态占位同样消除 CLS（blur 只影响观感不影响布局）。
 */
export const POSTER_BLUR_DATA_URL =
  "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='8'%20height='12'%3E%3Crect%20width='8'%20height='12'%20fill='%231e1e2a'/%3E%3C/svg%3E";

export const BACKDROP_BLUR_DATA_URL =
  "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='16'%20height='9'%3E%3Crect%20width='16'%20height='9'%20fill='%2315151e'/%3E%3C/svg%3E";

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
