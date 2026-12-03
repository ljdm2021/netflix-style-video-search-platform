/** 骨架屏基元：所有骨架统一 animate-pulse + elevated 底色 */

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-card bg-elevated ${className ?? ""}`}
    />
  );
}

/** 卡片骨架：尺寸与 MovieCard 一致（2:3 海报 + 标题 + 年份两行），防止 CLS */
export function CardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[2/3] w-full" />
      <Skeleton className="mt-2 h-4 w-3/4" />
      <Skeleton className="mt-1.5 h-3 w-1/3" />
    </div>
  );
}

/** 卡片流骨架：标题占位 + 一排卡片 */
export function CardRowSkeleton({ title }: { title?: string }) {
  return (
    <section className="py-6">
      {title ? (
        <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      ) : (
        <Skeleton className="mb-4 h-6 w-32" />
      )}
      <ul className="flex flex-col gap-5 md:flex-row md:gap-3 md:overflow-hidden md:py-4">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="w-full shrink-0 md:w-[170px]">
            <CardSkeleton />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 演员表骨架：一排圆形头像 + 名字行 */
export function CastSkeleton() {
  return (
    <section className="rounded-lg bg-surface p-5 shadow-card md:p-8" aria-busy="true">
      <Skeleton className="mb-4 h-6 w-24" />
      <ul className="flex gap-4 overflow-hidden">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="w-24 shrink-0">
            <Skeleton className="aspect-square w-24 rounded-full" />
            <Skeleton className="mx-auto mt-2 h-4 w-16" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 搜索结果骨架：海报缩略 + 两行文本的横向列表（M3 搜索页使用） */
export function SearchSkeleton() {
  return (
    <ul className="flex flex-col gap-4" aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="flex gap-4">
          <Skeleton className="aspect-[2/3] w-20 shrink-0" />
          <div className="flex flex-1 flex-col justify-center gap-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-full" />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** 详情页整页骨架（路由 loading.tsx 用） */
export function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-8 py-6" aria-busy="true">
      <section className="overflow-hidden rounded-lg bg-surface shadow-card">
        <Skeleton className="h-44 w-full rounded-none md:h-64" />
        <div className="flex flex-col gap-5 p-5 pt-0 md:flex-row md:p-8 md:pt-0">
          <Skeleton className="-mt-16 aspect-[2/3] w-32 shrink-0 md:-mt-24 md:w-44" />
          <div className="flex flex-1 flex-col gap-3 md:pt-2">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        </div>
      </section>
    </div>
  );
}

export { Skeleton };
