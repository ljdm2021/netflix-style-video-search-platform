import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-2xl font-bold">404 · 页面不存在</h1>
      <p className="text-sm text-secondary">
        你访问的页面或影片可能已被移除，链接也可能输入有误
      </p>
      <Link
        href="/"
        className="mt-2 rounded-sm bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
      >
        返回首页
      </Link>
    </div>
  );
}
