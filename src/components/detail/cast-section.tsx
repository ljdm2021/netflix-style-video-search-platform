import Image from "next/image";
import { getMovieCredits } from "@/lib/tmdb/endpoints";
import { tmdbPosterUrl } from "@/lib/tmdb/images";

/** 演员表 async 分区：由页面层 Suspense 包裹，晚于头部流式返回 */
export async function CastSection({ movieId }: { movieId: number }) {
  const credits = await getMovieCredits(movieId);
  const cast = credits.cast.slice(0, 18);
  if (cast.length === 0) return null;

  return (
    <section className="rounded-lg bg-surface p-5 shadow-card md:p-8">
      <h2 className="mb-4 text-lg font-semibold">演员表</h2>
      <ul className="scrollbar-hide flex gap-4 overflow-x-auto">
        {cast.map((member, index) => {
          const profile = tmdbPosterUrl(member.profile_path, "w185");
          return (
            <li key={`${member.id}-${index}`} className="w-24 shrink-0 text-center">
              <div className="relative mx-auto aspect-square w-24 overflow-hidden rounded-full bg-elevated">
                {profile ? (
                  <Image
                    src={profile}
                    alt={member.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xl text-muted">
                    {member.name.slice(0, 1)}
                  </div>
                )}
              </div>
              <div className="mt-2 truncate text-sm" title={member.name}>
                {member.name}
              </div>
              <div className="truncate text-xs text-muted" title={member.character}>
                {member.character}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
