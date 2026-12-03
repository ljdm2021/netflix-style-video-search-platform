"use client";

import { ErrorState } from "@/components/ui/error-state";

/** 根级 Error Boundary：捕获未被路由级边界处理的异常，提供重试入口 */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="页面出错了"
      description={
        process.env.NODE_ENV === "development"
          ? error.message
          : error.digest
            ? `服务暂时不可用（错误标识 ${error.digest}），请稍后重试`
            : "服务暂时不可用，请稍后重试"
      }
      action={
        <button
          type="button"
          onClick={reset}
          className="rounded-sm bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          重试
        </button>
      }
    />
  );
}
