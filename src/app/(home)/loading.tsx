import { CardRowSkeleton } from "@/components/ui/skeletons";

export default function HomeLoading() {
  return (
    <div className="flex flex-col gap-2 py-6" aria-busy="true">
      <CardRowSkeleton />
      <CardRowSkeleton />
    </div>
  );
}
