import { EmptyState } from "@/components/ui/empty-state";

/** 离线兜底页：SW 预缓存，导航断网时兜底展示（收藏页仍可从 IndexedDB 直读） */
export default function OfflinePage() {
  return (
    <EmptyState
      title="当前处于离线状态"
      description="网络恢复后即可继续浏览影片。你的收藏保存在本地，断网时收藏页依然完整可用。"
    />
  );
}
