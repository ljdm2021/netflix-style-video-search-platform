"use client";

import { ThemeToggle } from "@/components/ui/theme-toggle";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-base/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-4 md:px-8">
        <span className="text-xl font-black tracking-widest text-accent">NETFLEX</span>
        <div className="flex items-center gap-3">
          {/* 搜索入口占位：M3 阶段接入搜索状态机 */}
          <div className="hidden w-56 cursor-not-allowed rounded-sm border border-line px-3 py-1.5 text-sm text-muted select-none sm:block">
            搜索功能即将上线
          </div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
