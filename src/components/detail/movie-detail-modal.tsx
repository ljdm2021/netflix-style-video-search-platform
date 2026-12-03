"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * 拦截路由模态壳：
 * - URL 已变为 /movie/[id]，但背景页保留（Parallel slot 承载）
 * - Esc / 点击遮罩 / 关闭按钮 → router.back() 回到卡片流
 * - 锁定背景滚动；刷新或直达 URL 时由 Next 落入独立详情页
 */
export function DetailModal({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") router.back();
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [router]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] overflow-y-auto bg-overlay p-4 pt-14 md:p-10 md:pt-16"
      onClick={(event) => {
        if (event.target === event.currentTarget) router.back();
      }}
    >
      <button
        type="button"
        aria-label="关闭详情"
        onClick={() => router.back()}
        className="fixed top-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-elevated text-xl text-secondary transition-colors hover:text-primary"
      >
        ✕
      </button>
      <div className="mx-auto max-w-3xl">{children}</div>
    </div>
  );
}
