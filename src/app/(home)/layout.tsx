import type { ReactNode } from "react";

/**
 * (home) 路由组的 Parallel Routes 布局：
 * - children：正常页面内容（卡片流）
 * - modal：@modal 槽位渲染的拦截模态
 * 直达 /movie/[id] 时拦截不生效，modal 槽位由 default.tsx 返回 null
 */
export default function HomeLayout({
  children,
  modal,
}: {
  children: ReactNode;
  modal: ReactNode;
}) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
