"use client";

import { useEffect, useState } from "react";

/**
 * PWA 客户端件：
 * 1. SW 注册 —— 仅生产环境注册（dev 下 SW 缓存会干扰 HMR）
 * 2. 离线提示条 —— navigator.onLine + 事件监听，断网时告知收藏仍可用
 */
export function PwaProvider() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // SW 注册失败不阻塞主功能（隐私模式等场景）
      });
    }

    setOffline(!navigator.onLine);
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-0 left-0 right-0 z-[90] bg-surface px-4 py-2 text-center text-sm text-secondary shadow-card"
    >
      网络已断开 —— 收藏与离线快照仍可浏览
    </div>
  );
}
