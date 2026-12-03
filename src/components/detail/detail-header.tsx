import Image from "next/image";
import { FavoriteButton } from "./favorite-button";
import {
  tmdbBackdropUrl,
  tmdbPosterUrl,
  POSTER_BLUR_DATA_URL,
  BACKDROP_BLUR_DATA_URL,
} from "@/lib/tmdb/images";
import type { MovieDetail } from "@/lib/tmdb/schema";

/**
 * 详情页头部（海报/背景/元信息/简介），被独立详情页与拦截模态共用。
 * 演员表与相似推荐作为独立 async section 在页面层用 Suspense 包裹（Day 12~14）。
 */
export function DetailHeader({ detail }: { detail: MovieDetail }) {
  const poster = tmdbPosterUrl(detail.poster_path, "w342");
  const backdrop = tmdbBackdropUrl(detail.backdrop_path, "w780");
  const runtime = detail.runtime
    ? `${Math.floor(detail.runtime / 60)}h ${detail.runtime % 60}m`
    : null;

  return (
    <article className="overflow-hidden rounded-lg bg-surface shadow-card">
      <div className="relative h-44 w-full md:h-64">
        {backdrop ? (
          <Image
            src={backdrop}
            alt=""
            fill
            sizes="100vw"
            placeholder="blur"
            blurDataURL={BACKDROP_BLUR_DATA_URL}
            className="object-cover"
            priority
          />
        ) : (
          <div className="h-full w-full bg-elevated" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/40 to-transparent" />
      </div>

      <div className="flex flex-col gap-5 p-5 pt-0 md:flex-row md:p-8 md:pt-0">
        <div className="relative -mt-16 aspect-[2/3] w-32 shrink-0 overflow-hidden rounded-card border border-line shadow-card md:-mt-24 md:w-44">
          {poster ? (
            <Image
              src={poster}
              alt={detail.title ?? ""}
              fill
              sizes="(max-width: 768px) 128px, 176px"
              placeholder="blur"
              blurDataURL={POSTER_BLUR_DATA_URL}
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted">
              暂无海报
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold md:text-3xl">{detail.title}</h1>
          {detail.tagline ? (
            <p className="mt-1 text-sm text-secondary italic">“{detail.tagline}”</p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-secondary">
            <span className="rounded-sm bg-accent px-1.5 py-0.5 font-semibold text-white">
              ★ {detail.vote_average.toFixed(1)}
            </span>
            {runtime ? <span>{runtime}</span> : null}
            {detail.status ? <span>{detail.status}</span> : null}
          </div>

          {detail.genres.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {detail.genres.map((genre) => (
                <span
                  key={genre.id}
                  className="rounded-full border border-line px-3 py-0.5 text-xs text-secondary"
                >
                  {genre.name}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-4">
            <FavoriteButton
              item={{
                id: detail.id,
                title: detail.title ?? "",
                posterPath: detail.poster_path ?? null,
                releaseYear: (detail.release_date ?? "").slice(0, 4),
                voteAverage: detail.vote_average,
              }}
            />
          </div>

          <p className="mt-4 text-sm leading-relaxed text-secondary md:text-base">
            {detail.overview || "暂无剧情简介"}
          </p>
        </div>
      </div>
    </article>
  );
}
