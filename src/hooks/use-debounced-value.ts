"use client";

import { useEffect, useState } from "react";

/**
 * 防抖：值停止变化 delayMs 毫秒后才对外发布。
 * 清理函数取消上一个定时器 —— 快速连续输入时只有最后一次能存活，
 * 这是"快速输入 5 个字符仅发 1~2 个请求"的第一道闸门。
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
