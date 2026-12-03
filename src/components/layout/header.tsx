"use client";

import { Suspense } from "react";
import { SearchInput } from "@/components/search/search-input";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-base/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-4 md:px-8">
        <span className="text-xl font-black tracking-widest text-accent">NETFLEX</span>
        <div className="flex items-center gap-3">
          {/* useSearchParams 需要一个 Suspense 边界兜底静态渲染场景 */}
          <Suspense fallback={null}>
            <SearchInput />
          </Suspense>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
