"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

/**
 * L2 客户端缓存的 staleTime/gcTime 分级策略（按数据类型，不是全局一刀切）：
 * - 详情/演员表/相似推荐：staleTime 10min —— 详情页 ↔ 首页往返命中内存缓存，秒开零请求
 * - 列表（trending/popular/similar 首屏）：默认 5min
 * - 搜索：staleTime 0 —— 只借 useQuery 的在途去重与无限滚动分页管理，不缓存结果
 * gcTime 统一 30min：用户离开后内存里再留半小时，回来仍然秒开。
 */
const STALE_TIME = {
  DETAIL: 10 * 60 * 1000,
  LIST: 5 * 60 * 1000,
  SEARCH: 0,
} as const;

export function Providers({ children }: { children: React.ReactNode }) {
  // useState 保证 SSR/客户端两栖场景下 QueryClient 单例（模块级实例会在请求间泄漏）
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: STALE_TIME.LIST,
            gcTime: 30 * 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

export { STALE_TIME };
