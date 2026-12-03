import type { Metadata } from "next";
import Link from "next/link";
import { SearchResultsClient } from "@/components/search/search-results-client";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { searchMulti } from "@/lib/tmdb/endpoints";

type SearchPageProps = {
  searchParams: Promise<{ q?: string }>;
};

/**
 * 搜索结果页：?q= 即状态 —— 可分享、可收藏、可前进后退。
 * 服务端按 q 预取首屏结果（searchMulti 直连 TMDB，不走代理，省一跳）；
 * Header 下拉与本页各司其职：下拉管即时反馈，本页管完整结果。
 */
export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const q = (await searchParams).q?.trim() ?? "";
  return { title: q ? `「${q}」的搜索结果 - NETFLEX` : "搜索 - NETFLEX" };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const query = (await searchParams).q?.trim() ?? "";

  if (!query) {
    return (
      <EmptyState
        title="搜点什么吧"
        description="在顶部搜索框输入电影或剧集名称，支持中文与英文关键词。"
        action={
          <Link
            href="/"
            className="rounded-sm bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            返回首页
          </Link>
        }
      />
    );
  }

  try {
    const data = await searchMulti(query);

    if (data.results.length === 0) {
      return (
        <EmptyState
          title={`没有找到与「${query}」相关的结果`}
          description="换个关键词试试，或检查拼写是否正确。"
        />
      );
    }

    return (
      <div className="py-6 pb-16">
        <h1 className="mb-6 text-lg font-semibold">
          「{query}」的搜索结果
          <span className="ml-2 text-sm font-normal text-muted">
            本页 {data.results.length} 条 · 共 {data.total_pages} 页
          </span>
        </h1>
        {/* 首页结果 RSC 直出（SSR），后续分页由客户端无限滚动续接 */}
        <SearchResultsClient query={query} initialData={data} />
      </div>
    );
  } catch (error) {
    return (
      <ErrorState
        title="搜索服务暂时不可用"
        description={error instanceof Error ? error.message : "请稍后重试"}
        action={
          <Link
            href={`/search?q=${encodeURIComponent(query)}`}
            className="rounded-sm bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            刷新重试
          </Link>
        }
      />
    );
  }
}
