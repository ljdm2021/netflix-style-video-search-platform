# NETFLEX —— Netflix 风格影视搜索平台

基于 Next.js 15 App Router 的影视发现应用：卡片流浏览、拦截路由模态详情、全链路搜索（防抖/竞态/历史/URL 同步）、三层缓存、PWA 离线收藏。数据来自 [TMDB](https://www.themoviedb.org/)。

> 教学向全栈项目，按里程碑推进（M1 工程地基 → M2 核心页面 → M3 搜索专项 → M4 缓存与图片性能 → M5 上线打磨），每阶段总结见 [docs/summaries](docs/summaries/README.md)。

## 功能总览

- **卡片流**：移动端纵列 / 桌面横向滚动（scroll-snap + hover 放大让位），首页四条流并行取数
- **模态详情**：Parallel + Intercepting Routes —— 点卡片 URL 变为 `/movie/[id]` 但不跳页；刷新/直达落独立详情页
- **搜索**：useReducer 状态机 + 300ms 防抖 + AbortController/请求序号双保险防竞态；关键词高亮（零 `dangerouslySetInnerHTML`）；键盘导航；搜索历史；`?q=` 可分享可后退
- **收藏**：IndexedDB（Dexie）持久化 + Zustand 内存投影，离线完整可用；详情快照离线浏览
- **缓存**：L1 服务端 fetch cache + tag 工厂 / L2 TanStack Query 分级 staleTime / L3 IndexedDB / SW 浏览器缓存
- **性能**：next/image sizes 断点精确声明 + blur 占位；搜索结果无限滚动；收藏页 react-virtuoso 虚拟化
- **PWA**：手写 Service Worker（静态 cache-first / API network-first + 兜底）、可安装、离线页
- **SEO**：动态 OG + JSON-LD VideoObject 富摘要 + sitemap（热门 500）+ robots

## 快速开始

```bash
npm install

# 1. 在 .env.local 中填入你自己的 TMDB API Key（https://www.themoviedb.org/settings/api）
#    TMDB_API_KEY=xxxxxxxx
# 2. 可选：国内网络可配置镜像代理
#    TMDB_BASE_URL=https://api.tmdb.org/3

npm run dev
```

访问 http://localhost:3000 。所有环境变量：

| 变量                   | 必填 | 说明                                                  |
| ---------------------- | ---- | ----------------------------------------------------- |
| `TMDB_API_KEY`         | 是   | TMDB v3 API Key，只存服务端，前端 bundle 零暴露       |
| `TMDB_BASE_URL`        | 否   | 镜像代理地址，默认官方 `https://api.themoviedb.org/3` |
| `NEXT_PUBLIC_SITE_URL` | 否   | sitemap/robots 的绝对地址，生产环境配置正式域名       |

## 常用命令

```bash
npm run dev        # 开发（Turbopack）
npm run build      # 生产构建
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm run test       # vitest 单元测试（35 个：状态机/历史/缓存 key/schema）
npm run test:e2e   # Playwright 主链路（自动构建 + 本地 mock TMDB，无需真实 Key）
```

## 架构

### 路由结构（App Router）

```text
src/app/
├── (home)/page.tsx                  # 首页四条卡片流（Promise.allSettled 并行）
├── (home)/@modal/(.)movie/[id]/     # 拦截路由：软导航时详情渲染进模态槽位
├── movie/[id]/page.tsx              # 独立详情页（RSC 直出 + JSON-LD）
├── search/page.tsx                  # 搜索结果页（?q= 驱动，服务端预取首屏 + 客户端无限滚动）
├── favorites/page.tsx               # 收藏页（Dexie + react-virtuoso）
├── offline/page.tsx                 # SW 离线兜底页
├── api/tmdb/[...path]/route.ts      # TMDB 白名单代理（Key 不落前端）
├── sitemap.ts / robots.ts           # SEO
└── layout.tsx / providers.tsx       # 根布局 + TanStack Query Provider
```

### 数据流与三层缓存

```mermaid
flowchart LR
    A[浏览器] -->|RSC 请求| B["L1 服务端缓存<br/>fetch cache + next.tags<br/>revalidate 1h~1d"]
    A -->|客户端导航| C["L2 TanStack Query<br/>详情 10min / 列表 5min / 搜索 0"]
    A -.->|离线| G[("L3 IndexedDB<br/>favorites + detailCache")]
    B -->|miss| D["缓存 key 工厂<br/>lib/cache/keys.ts"]
    C -->|miss| E["/api/tmdb 白名单代理"]
    C -.->|双写| G
    D --> E --> F[TMDB API]
    S["Service Worker<br/>静态 cache-first<br/>API network-first"] -.-> A
```

- **L1**（`lib/cache/keys.ts`）：revalidate 与 tags 唯一声明处，组 tag + 细 tag 双粒度，`mediaTags(id)` 预留写后精准失效
- **L2**（`app/providers.tsx`）：按数据类型分级 `staleTime`，详情页 ↔ 首页往返命中内存缓存零请求
- **L3**（`lib/dexie/`）：Zustand 是内存投影、Dexie 是单一数据源，写操作 = 写库 → 回读刷新
- **SW**（`public/sw.js`）：手写实现，静态 cache-first / TMDB network-first + 兜底 / 导航 offline 页

## 关键选型说明

| 决策                    | 理由                                                                         | 放弃的方案                                                  |
| ----------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------- |
| zod 边界校验            | TMDB 是外部系统边界，运行时校验一次内部全可信                                | 手写 interface（零保护）、OpenAPI codegen                   |
| Route Handler 代理 Key  | Key 进 bundle 任何人 F12 可盗用刷配额                                        | `NEXT_PUBLIC_` 直传（面试雷点）                             |
| useReducer 搜索状态机   | 判别联合排除"不可能状态"，转移可枚举可单测                                   | 多 useState 布尔位（矛盾态）、XState（依赖重）              |
| TanStack Query          | 客户端导航重挂载需内存缓存；分级 staleTime 是策略证据                        | SWR（二选一）、塞 Zustand（服务器状态当客户端状态是反模式） |
| Dexie/IndexedDB 存收藏  | 结构化、可增长、需索引；localStorage 5MB 上限必炸                            | localStorage 存 JSON 大对象                                 |
| 手写 Service Worker     | 项目用 Turbopack 构建，@serwist/next 主要面向 webpack；策略简单可控          | serwist、next-pwa（停更）                                   |
| 搜索历史用 localStorage | ≤10 条同步字符串，IndexedDB 属过度设计                                       | IndexedDB、cookie、服务端存储                               |
| 砍掉 MeiliSearch        | 部署/同步成本与收益不成比例（详见 [M3 总结](docs/summaries/03-搜索专项.md)） | Docker MeiliSearch + 导入脚本                               |

## 性能数据

> 以下运行时指标需要在配置 `TMDB_API_KEY` 的真实环境测量，测好后回填此表（方法与记录模板见 [M4 总结](docs/summaries/04-缓存与图片性能.md)）。

| 指标                  | 优化前   | 优化后        | 说明                                         |
| --------------------- | -------- | ------------- | -------------------------------------------- |
| 首页图片传输量        | 待测     | 待测          | sizes 断点声明 + AVIF/WebP + blur 占位       |
| 详情页往返请求数      | 每次重发 | 0（10min 内） | L2 staleTime 10min                           |
| Lighthouse 移动端四项 | 待测     | 待测          | Performance/Accessibility/Best Practices/SEO |
| 虚拟化列表滚动帧率    | 待测     | 待测          | 1000+ 条收藏 + react-virtuoso                |

构建产物（已测量）：`/favorites` 57.9 kB（Dexie+Zustand+Virtuoso 按路由隔离）、`/movie` 2.58 kB、`/search` 1.48 kB、共享 First Load JS 243 kB。

## 工程链路

- **质量门禁**：Husky + lint-staged（pre-commit：prettier + eslint）+ commitlint（Conventional Commits）+ CI（lint / typecheck / vitest / Playwright E2E）
- **测试策略**：纯逻辑（状态机/缓存 key/schema/历史）单测覆盖；E2E 只保一条主链路（搜索→模态→收藏→刷新持久化），用本地 mock TMDB 全链路确定性运行

## 项目结构

```text
src/
├── app/          # 路由（见上文架构）
├── components/   # card / detail / search / layout / ui / pwa
├── hooks/        # useDebouncedValue / useSearchMachine / useInfiniteScroll
├── lib/
│   ├── cache/    # keys.ts 缓存 key 工厂
│   ├── dexie/    # db.ts / favorites-repo / detail-cache-repo
│   └── tmdb/     # client.ts(SDK) / endpoints.ts / schema.ts(zod) / client-api.ts(客户端取数)
├── stores/       # favorites-store.ts (Zustand)
└── styles/       # globals.css 设计 tokens（深色默认，data-theme 换肤）
```

## 待办 / 已知限制

- tv 条目暂无独立详情页（卡片降级为不可点击），剧集详情是后续加分项
- GIF 演示（模态交互/搜索高亮/无限滚动）待运行环境就绪后录制补入
- 性能对比表数字待真实环境回填
