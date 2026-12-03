import { SearchSkeleton } from "@/components/ui/skeletons";

/** 搜索页路由级骨架：与结果列表布局一致，防 CLS */
export default function SearchLoading() {
  return (
    <div className="py-6 pb-16">
      <div className="mb-6 h-7 w-64 animate-pulse rounded-card bg-elevated" />
      <SearchSkeleton />
    </div>
  );
}
