import type { ReactNode } from "react";

type ErrorStateProps = {
  title?: string;
  description?: string;
  /** 由客户端边界（error.tsx）传入重试按钮；服务端场景可不传 */
  action?: ReactNode;
};

/** 错误状态：网络错误 / 上游接口异常等场景复用 */
export function ErrorState({
  title = "内容加载失败",
  description,
  action,
}: ErrorStateProps) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description ? (
        <p className="max-w-md text-sm text-secondary">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
