import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Header } from "@/components/layout/header";
import { PwaProvider } from "@/components/pwa/pwa-provider";
import { Providers } from "./providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Netflex —— Netflix 风格影视搜索平台",
  description: "发现热门电影与剧集：卡片流浏览、智能搜索、个人收藏",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "NETFLEX",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0f",
};

// 首帧前同步设置主题，避免深色默认下浅色闪屏（FOUC）
const themeInitScript = `(function(){try{var t=localStorage.getItem("theme");document.documentElement.dataset.theme=t==="light"?"light":"dark";}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <Providers>
          <Header />
          <main className="mx-auto max-w-[1400px] px-4 md:px-8">{children}</main>
          <PwaProvider />
        </Providers>
      </body>
    </html>
  );
}
