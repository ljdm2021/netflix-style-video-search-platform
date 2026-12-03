"use client";

import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  SEARCH_HISTORY_CHANGED_EVENT,
  addSearchHistory,
  clearSearchHistory,
  listSearchHistory,
  removeSearchHistory,
} from "@/lib/search-history";
import { mediaDisplayName, mediaReleaseYear, type MediaSummary } from "@/lib/tmdb/schema";
import { tmdbPosterUrl } from "@/lib/tmdb/images";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useSearchMachine } from "@/hooks/use-search-machine";
import { SearchHighlight } from "./search-highlight";

const DEBOUNCE_MS = 300;
const RESULT_LIMIT = 6;

/**
 * Header 搜索框：
 * - 防抖 300ms 触发状态机请求；AbortController + requestId 双保险防竞态
 * - idle 展示历史面板（点击直达）；结果面板支持 ↑↓ + Enter 键盘导航
 * - 防抖后 router.replace 同步 ?q=，URL 即状态（可分享/可后退）
 * - URL 外部变化（后退/前进/分享链接）回流到输入框，lastRequested 去重防双发
 */
export function SearchInput() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  const [value, setValue] = useState(urlQuery);
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debouncedQuery = useDebouncedValue(value, DEBOUNCE_MS);
  const { state, input, request, reset } = useSearchMachine();

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** 由本组件写入 URL 的词：URL 回流时据此识别"自己的回声"，跳过 */
  const selfPushedRef = useRef<string | null>(null);
  /** 最近一次实际发出的请求词：任何路径（防抖/URL 回流）据此去重 */
  const lastRequestedRef = useRef<string | null>(null);

  // 历史列表同步（本组件写入 + 其他实例通过事件通知）
  useEffect(() => {
    const sync = () => setHistory(listSearchHistory());
    sync();
    window.addEventListener(SEARCH_HISTORY_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SEARCH_HISTORY_CHANGED_EVENT, sync);
  }, []);

  // 防抖触发请求 + URL 同步。注：声明在 URL 回流 effect 之前，
  // 保证首屏带 ?q= 挂载时由这里发起唯一一次请求。
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q === lastRequestedRef.current) return; // 回声/重复词，跳过
    lastRequestedRef.current = q;
    if (!q) {
      reset();
      return;
    }
    input(q);
    selfPushedRef.current = q;
    addSearchHistory(q);
    request(q);
    if (urlQuery !== q) {
      router.replace(`/search?q=${encodeURIComponent(q)}`, { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- urlQuery 仅作比较，不作为触发源
  }, [debouncedQuery, input, request, reset, router]);

  // URL 外部变化（后退/前进/分享链接/点历史提交）：回流到输入框与状态机
  useEffect(() => {
    if (urlQuery === selfPushedRef.current) return;
    selfPushedRef.current = null;
    setValue(urlQuery);
    const q = urlQuery.trim();
    if (q === lastRequestedRef.current) return;
    lastRequestedRef.current = q;
    if (q) {
      input(q);
      request(q);
    } else {
      reset();
    }
  }, [urlQuery, input, request, reset]);

  // 点击面板外关闭
  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, []);

  const results: MediaSummary[] =
    state.status === "success" ? state.results.slice(0, RESULT_LIMIT) : [];

  const commitSearch = useCallback(
    (raw: string) => {
      const q = raw.trim();
      if (!q) return;
      setValue(q);
      input(q);
      lastRequestedRef.current = q;
      selfPushedRef.current = q;
      setOpen(false);
      inputRef.current?.blur();
      addSearchHistory(q);
      request(q);
      router.push(`/search?q=${encodeURIComponent(q)}`);
    },
    [input, request, router],
  );

  const openResult = useCallback(
    (media: MediaSummary) => {
      const q = value.trim();
      if (q) {
        addSearchHistory(q);
        lastRequestedRef.current = q;
        selfPushedRef.current = q;
      }
      setOpen(false);
      inputRef.current?.blur();
      // 剧集无独立详情页（与 MovieCard 口径一致），回退到搜索页
      if (media.media_type === "tv") {
        router.push(`/search?q=${encodeURIComponent(mediaDisplayName(media))}`);
      } else {
        router.push(`/movie/${media.id}`);
      }
    },
    [router, value],
  );

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    const items = results.length > 0 ? results : history;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((i) =>
        items.length === 0 ? -1 : Math.min(i + 1, items.length - 1),
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex >= 0 && results.length > 0) {
        openResult(results[activeIndex]);
      } else if (activeIndex >= 0 && history[activeIndex]) {
        commitSearch(history[activeIndex]);
      } else {
        commitSearch(value);
      }
    }
  };

  const clearValue = () => {
    setValue("");
    setActiveIndex(-1);
    reset();
    lastRequestedRef.current = null;
    selfPushedRef.current = "";
    // 清掉 URL 里的 q，回到无搜索状态
    router.replace(pathname, { scroll: false });
    inputRef.current?.focus();
  };

  const query = value.trim();
  const panelId = "search-listbox";

  return (
    <div ref={rootRef} className="relative hidden sm:block">
      <div className="relative">
        <input
          ref={inputRef}
          id="site-search"
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={panelId}
          aria-activedescendant={
            activeIndex >= 0 ? `search-option-${activeIndex}` : undefined
          }
          aria-label="搜索电影或剧集"
          autoComplete="off"
          placeholder="搜索电影、剧集…"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="w-56 rounded-sm border border-line bg-surface px-3 py-1.5 text-sm text-primary placeholder:text-muted focus:border-secondary focus:outline-none md:w-64 [&::-webkit-search-cancel-button]:hidden"
        />
        {value ? (
          <button
            type="button"
            aria-label="清空搜索词"
            onClick={clearValue}
            className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-muted hover:text-primary"
          >
            ×
          </button>
        ) : null}
      </div>

      {open ? (
        <div
          id={panelId}
          role="listbox"
          aria-label="搜索建议"
          className="absolute top-full right-0 z-50 mt-2 w-full min-w-72 overflow-hidden rounded-card border border-line bg-surface shadow-card md:w-80"
        >
          {state.status === "loading" ? (
            <div className="flex items-center gap-2 px-4 py-3 text-sm text-muted">
              <span
                aria-hidden
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-accent"
              />
              正在搜索「{query}」…
            </div>
          ) : null}

          {state.status === "empty" ? (
            <div className="px-4 py-3 text-sm text-secondary">
              没有找到与「<span className="text-accent">{state.query}</span>」相关的结果
            </div>
          ) : null}

          {state.status === "error" ? (
            <div className="px-4 py-3 text-sm text-secondary">
              搜索出错了：{state.message}
            </div>
          ) : null}

          {results.length > 0 ? (
            <ul>
              {results.map((media, index) => {
                const poster = tmdbPosterUrl(media.poster_path, "w154");
                const active = index === activeIndex;
                return (
                  <li
                    key={`${media.media_type ?? "movie"}-${media.id}`}
                    id={`search-option-${index}`}
                    role="option"
                    aria-selected={active}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => openResult(media)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${
                      active ? "bg-elevated" : ""
                    }`}
                  >
                    <div className="aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-sm bg-base">
                      {poster ? (
                        <Image
                          src={poster}
                          alt=""
                          width={40}
                          height={60}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm text-primary">
                        <SearchHighlight text={mediaDisplayName(media)} query={query} />
                      </div>
                      <div className="text-xs text-muted">
                        {media.media_type === "tv" ? "剧集" : "电影"} ·{" "}
                        {mediaReleaseYear(media) || "未知年份"} ·{" "}
                        {media.vote_average.toFixed(1)} 分
                      </div>
                    </div>
                  </li>
                );
              })}
              <li
                role="presentation"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commitSearch(value)}
                className="cursor-pointer border-t border-line px-4 py-2 text-center text-xs text-muted hover:bg-elevated hover:text-primary"
              >
                查看全部「{query}」的搜索结果
              </li>
            </ul>
          ) : null}

          {state.status !== "loading" &&
          state.status !== "success" &&
          state.status !== "empty" &&
          state.status !== "error" ? (
            <div>
              {history.length > 0 ? (
                <>
                  <ul>
                    {history.map((term, index) => (
                      <li
                        key={term}
                        id={`search-option-${index}`}
                        role="option"
                        aria-selected={index === activeIndex}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => commitSearch(term)}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 ${
                          index === activeIndex ? "bg-elevated" : ""
                        }`}
                      >
                        <span className="truncate text-sm text-secondary">{term}</span>
                        <button
                          type="button"
                          aria-label={`删除历史记录 ${term}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            removeSearchHistory(term);
                          }}
                          className="shrink-0 cursor-pointer text-muted hover:text-primary"
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => clearSearchHistory()}
                    className="w-full cursor-pointer border-t border-line px-4 py-2 text-xs text-muted hover:bg-elevated hover:text-primary"
                  >
                    清空搜索历史
                  </button>
                </>
              ) : (
                <div className="px-4 py-3 text-sm text-muted">
                  {query
                    ? "正在输入…松开键盘即开始搜索"
                    : "输入片名开始搜索，支持电影与剧集"}
                </div>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
