import type { ReactNode } from "react";

/**
 * 关键词高亮：按原文位置切分字符串，命中片段包 <mark>。
 * 纯字符串切分 + React 文本节点渲染，天然转义，零 dangerouslySetInnerHTML —— 防 XSS。
 */
export function SearchHighlight({
  text,
  query,
}: {
  text: string;
  query: string;
}): ReactNode {
  const q = query.trim();
  if (!q) return text;

  const lowerText = text.toLowerCase();
  const lowerQ = q.toLowerCase();
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let key = 0;

  while (true) {
    const hit = lowerText.indexOf(lowerQ, cursor);
    if (hit === -1) {
      if (cursor < text.length) nodes.push(text.slice(cursor));
      break;
    }
    if (hit > cursor) nodes.push(text.slice(cursor, hit));
    nodes.push(
      <mark key={key++} className="bg-transparent font-bold text-accent">
        {text.slice(hit, hit + q.length)}
      </mark>,
    );
    cursor = hit + q.length;
  }

  return <>{nodes}</>;
}
