"use client";

import { useEffect, useRef } from "react";

/**
 * 无限滚动哨兵：IntersectionObserver 进入视口（含 rootMargin 预加载缓冲）时触发回调。
 * 回调经 ref 转发，避免父组件每次渲染重建 observer；enabled 断开以停止观察。
 */
export function useInfiniteScroll(
  onIntersect: () => void,
  enabled = true,
): React.RefObject<HTMLDivElement | null> {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const callbackRef = useRef(onIntersect);

  useEffect(() => {
    callbackRef.current = onIntersect;
  });

  useEffect(() => {
    const element = sentinelRef.current;
    if (!element || !enabled) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          callbackRef.current();
        }
      },
      // 提前 400px 触发，用户滚到前数据已在路上（感知零等待）
      { rootMargin: "400px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled]);

  return sentinelRef;
}
