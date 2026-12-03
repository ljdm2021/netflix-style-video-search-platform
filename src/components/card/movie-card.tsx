import Image from "next/image";
import Link from "next/link";
import { mediaDisplayName, mediaReleaseYear, type MediaSummary } from "@/lib/tmdb/schema";
import { tmdbPosterUrl, POSTER_BLUR_DATA_URL } from "@/lib/tmdb/images";

/**
 * sizes 断点注解（防 oversized images 的关键）：
 * - 横向卡片流（CardRow）：移动全宽 / 桌面 170px 定宽
 * - 网格流（搜索/收藏快照）：2/3/4/6 列对应 50/33/25/17vw
 * 不写 sizes 时浏览器按视口全宽下载原图，这正是"加了 next/image 还是慢"的根因。
 */
export const CARD_SIZES_ROW = "(max-width: 768px) 92vw, 170px";
export const CARD_SIZES_GRID =
  "(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 17vw";

type MovieCardProps = {
  media: MediaSummary;
  /** 仅首屏前几张开启，避免全量懒加载拖慢 LCP（M4 阶段精细化） */
  priority?: boolean;
  sizes?: string;
};

export function MovieCard({
  media,
  priority = false,
  sizes = CARD_SIZES_ROW,
}: MovieCardProps) {
  const poster = tmdbPosterUrl(media.poster_path, "w342");
  // 剧集详情页暂未实现（M2 仅覆盖 movie），tv 条目降级为不可点击
  const href = media.media_type === "tv" ? null : `/movie/${media.id}`;

  const content = (
    <article className="group">
      <div className="relative aspect-[2/3] overflow-hidden rounded-card bg-surface shadow-card">
        {poster ? (
          <Image
            src={poster}
            alt={mediaDisplayName(media)}
            fill
            sizes={sizes}
            placeholder="blur"
            blurDataURL={POSTER_BLUR_DATA_URL}
            className="object-cover"
            priority={priority}
          />
        ) : (
          <div className="flex h-full items-center justify-center p-3 text-center text-sm text-muted">
            {mediaDisplayName(media)}
          </div>
        )}
        <span className="absolute right-1.5 bottom-1.5 rounded-sm bg-accent px-1.5 py-0.5 text-xs font-semibold text-white">
          {media.vote_average.toFixed(1)}
        </span>
      </div>
      <div className="mt-2 truncate text-sm text-secondary">
        {mediaDisplayName(media)}
      </div>
      <div className="text-xs text-muted">{mediaReleaseYear(media)}</div>
    </article>
  );

  return href ? (
    <Link href={href} className="block">
      {content}
    </Link>
  ) : (
    content
  );
}
