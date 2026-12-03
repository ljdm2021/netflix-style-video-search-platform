"use client";

import { ErrorState } from "@/components/ui/error-state";

/** 路由级 Error Boundary：影片详情接口异常只影响本页，不拖垮导航与首页 */
export default function MovieError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="影片详情加载失败"
      description={
        process.env.NODE_ENV === "development"
          ? error.message
          : "可能是网络波动或上游接口暂时不可用"
      }
      action={
        <button
          type="button"
          onClick={reset}
          className="rounded-sm bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          重新加载
        </button>
      }
    />
  );
}
