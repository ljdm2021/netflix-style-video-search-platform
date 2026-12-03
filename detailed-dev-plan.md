# Netflix 风格影视搜索平台 · 细化开发计划

> 基于 `netflix-style-movie-platform-plan.md` 细化，粒度到天/半天，每项任务含产出物与验收标准。
> 节奏：每周 10~15 小时，按 2~3 小时/天的块推进；每个任务块结束时 commit 一次（Conventional Commits）。

## 0. 里程碑总览

| 里程碑 | 时间 | 可演示成果 | 硬性验收 |
|---|---|---|---|
| M1 工程地基 | 第 1 周末 | 部署到 Vercel 的空壳首页（深色主题） | `tsc --noEmit` 通过、CI 绿、TMDB SDK 可取数 |
| M2 核心页面 | 第 3 周末 | 完整浏览链路：卡片流 → 模态详情 → 独立详情页 | 拦截路由可用、三套骨架屏、三种空状态 |
| M3 搜索专项 | 第 4 周末 | 搜索全链路（防抖/竞态/历史/URL 同步） | 快速输入仅发最后一次请求、`?q=` 可分享 |
| M4 缓存与性能 | 第 6 周末 | 性能对比数据完整 | Lighthouse 四项 ≥90、图片传输量对比表 |
| M5 上线打磨 | 第 8 周末 | 正式上线 + 完整 README | E2E 通过、PWA 可安装、OG 富摘要 |

依赖关系：M1 → M2 → M3/M4 可并行穿插 → M5。
风险缓冲：MeiliSearch 与 AI 推荐为可砍项，不占用里程碑时间。

## 1. 目标目录结构（阶段一末定型）

```text
src/
├── app/
│   ├── (home)/page.tsx              # 首页
│   ├── (home)/@modal/(.)movie/[id]/page.tsx   # 拦截路由：模态详情
│   ├── movie/[id]/page.tsx          # 独立详情页
│   ├── search/page.tsx              # 搜索页（?q= 驱动）
│   ├── favorites/page.tsx           # 收藏页
│   ├── api/tmdb/[...path]/route.ts  # Key 代理 Route Handler
│   ├── error.tsx / not-found.tsx / loading.tsx
│   └── layout.tsx
├── components/
│   ├── card/        # MovieCard, CardRow(横向滚动), CardSkeleton
│   ├── detail/      # DetailModal, CastList, SimilarRow
│   ├── search/      # SearchBar, SearchResults, HistoryList
│   └── ui/          # Button, EmptyState, ErrorState, Spinner
├── lib/
│   ├── tmdb/        # client.ts, types.ts, schema.ts(zod), endpoints/
│   ├── cache/       # keys.ts(缓存 key 工厂), revalidate.ts
│   └── dexie/       # db.ts, favoritesRepo.ts
├── hooks/           # useDebouncedValue, useSearchMachine, useInfiniteScroll
├── stores/          # favoritesStore.ts (Zustand + IndexedDB 同步)
└── styles/          # globals.css (design tokens)
tests/
├── unit/            # 搜索状态机、缓存 key、SDK schema
└── e2e/             # Playwright 主链路
```

## 2. 阶段一：工程地基与设计系统（第 1 周，Day 1~7）

### Day 1~2：脚手架与工程链路（约 5h）
- [ ] `create-next-app`（TS strict + App Router + Tailwind + ESLint）
- [ ] Prettier + ESLint 冲突规则对齐（`prettier` 作为 ESLint 插件）
- [ ] Husky + lint-staged + commitlint（`feat: xxx` 校验生效）
- [ ] GitHub Actions：push 跑 `lint + tsc --noEmit + vitest`
- 产出：可运行的空白应用，CI 绿
- 验收：故意提交坏格式代码被 hook 拦截；`tsc --noEmit` 0 错误

> **为什么这样做**：质量门禁必须在写第一行业务代码之前建立——此时改动成本为零；后续所有任务的验收都依赖"lint + tsc 全绿"这条基线。
> **好处**：坏代码进不了仓库；commit 历史可读可展示（README 里 120+ 规范提交本身就是加分项）；CI 绿是对"他人可复现"的信任背书。
> **其他实现方式**：① 只靠自觉不做门禁（几天后必然失控）；② 只做 pre-push 不做 pre-commit（提交更快但拦截更晚）；③ 用 Biome 一体化替代 ESLint+Prettier（速度更快、配置更少，代价是插件生态较小）。

### Day 3：设计 tokens（约 2.5h）
- [ ] `globals.css` 定义 CSS 变量：`--bg-base/--bg-surface/--text-primary/--accent-red` 等
- [ ] Tailwind 配置映射变量；深色为默认，`data-theme="light"` 覆盖
- [ ] 间距/圆角/阴影/动效时长 tokens 统一
- 验收：切换 `data-theme` 全局变色，无硬编码色值残留

> **为什么这样做**：深浅主题切换的本质是"变量换值"而非"组件改样式"；Netflix 深色主题是默认态而非附加态，先把 tokens 定死才能保证后续组件零硬编码色值。
> **好处**：换肤不需要改任何组件；间距/圆角/动效统一，UI 一致性可以用 grep 审查（搜不到 magic number 即合格）。
> **其他实现方式**：① 直接用 Tailwind 默认色板 + `dark:` 前缀（上手快，但前缀满天飞且语义色无法统一调整）；② CSS-in-JS 主题方案（运行时开销 + SSR 序列化复杂化）；③ 直接套 MUI/Chakra 主题（省事但失去 Netflix 风格的定制空间）。

### Day 4~5：TMDB SDK 层（约 5h）★本项目类型安全基石
- [ ] `lib/tmdb/schema.ts`：zod schema 覆盖 movie/tv/search 三类响应（只取用到的字段）
- [ ] `lib/tmdb/client.ts`：统一 fetch 封装——超时 8s、重试 2 次（指数退避）、错误归一为 `TmdbError`
- [ ] `app/api/tmdb/[...path]/route.ts`：服务端代理，`TMDB_API_KEY` 只存环境变量，前端 bundle 不出现 Key
- [ ] `next.config.ts` 配置 `images.remotePatterns`（image.tmdb.org）
- 产出：`getTrending / getMovieDetail / searchMulti` 三个类型化方法
- 验收：curl 代理路由返回数据；故意传错 Key 返回统一错误结构；`zod` 对畸形响应抛出可读错误

> **为什么这样做（zod 校验）**：TMDB 是典型系统边界，第三方 API 字段随时可能变化，编译期类型骗不过运行时；在边界校验一次，内部全部可信。
> **好处**：畸形响应在 SDK 层就抛出可读错误，而不是在组件深处 `undefined.xxx` 白屏；schema 本身就是接口文档，简历可讲"非信任外部数据"设计。
> **其他实现方式**：① 只手写 TS interface 不做运行时校验（零保护，字段一改静默出错）；② OpenAPI codegen（TMDB 官方 spec 质量一般，字段裁剪仍要手做）；③ GraphQL BFF（TMDB 不支持 GraphQL，需自建网关，成本不成比例）。
>
> **为什么这样做（代理路由）**：API Key 一旦进前端 bundle，任何人 F12 就能盗用刷爆配额；Route Handler 是 Key 不落前端、浏览器端零暴露的唯一路径。
> **好处**：安全加分点 + 可以顺带在服务端加缓存与重试，一举两得。
> **其他实现方式**：① `NEXT_PUBLIC_` 直接前端调用（最省事，属于面试雷点）；② Edge Middleware 转发（效果等同，可作替代）；③ 依赖第三方代理服务（多一个不可控依赖方）。

### Day 6~7：双形态布局骨架（约 5h）
- [ ] Header（Logo + 搜索入口 + 主题切换）+ 主布局容器
- [ ] 移动端（<768px）：单列纵向流；桌面：横向滚动卡片流容器（先放占位卡片）
- [ ] 首页接入真实 trending 数据，渲染第一排卡片
- 产出：M1 可部署
- 验收：375px 与 1440px 截图各一张；Vercel 部署成功

> **为什么这样做**：Netflix 桌面的横向卡片流在手机上与页面纵向滚动方向冲突，手感极差；"移动纵列 / 桌面横流"双形态是响应式设计的经典取舍，也是原计划明确的验收项。
> **好处**：一份代码两种形态，体现媒体查询/容器查询功底；移动端纵向流符合拇指操作热区。
> **其他实现方式**：① 移动端保留横向滚（保留特色但滑动打架）；② 全端统一网格布局（体验平庸，失去 Netflix 特色）；③ 移动端/桌面端拆成两个路由两套页面（维护两份，得不偿失）。

**周自查**：CI 三项全绿？Key 是否确认不在客户端代码中出现？commit 是否全部符合规范？
- [ ] **阶段总结**：验收通过后输出 `docs/summaries/01-工程地基.md`（模板与要求见第 8 节）

## 3. 阶段二：核心页面（第 2~3 周，Day 8~21）

### 第 2 周：卡片流与首页

#### Day 8~9：CardRow 横向滚动组件（约 5h）
- [ ] scroll-snap（`snap-x snap-mandatory`）+ 隐藏滚动条 + 左右翻页按钮
- [ ] 边缘渐隐遮罩（mask-image 渐变）
- [ ] hover 放大 + 兄弟卡片让位（scale + z-index 过渡），移动端降级为点击
- 验收：滚动手感顺滑，DevTools Performance 录制无强制重排告警

> **为什么这样做**：scroll-snap 让浏览器合成器线程原生处理对齐与惯性，比 JS 监听 scroll 手算偏移量代码更少且天然不掉帧。
> **好处**：流畅度由浏览器保证；触屏/滚轮/键盘拖动行为统一，无需为每种输入写分支。
> **其他实现方式**：① embla-carousel / react-slick 等轮播库（功能全，但增加体积与抽象成本）；② JS `translateX` 全自实现（控制力最强，最容易写出掉帧代码）；③ 裸 `overflow-x: auto` 不加 snap（能用但对齐体验降级明显）。

#### Day 10~11：Parallel + Intercepting Routes（约 6h）★最难项，先通后叠
- [ ] Step1：独立详情页 `/movie/[id]` 先做通（RSC 直出 + `generateMetadata`）
- [ ] Step2：`app/(home)/@modal/(.)movie/[id]/page.tsx` 拦截路由 + 布局槽位
- [ ] Step3：模态打开动画（背景缩放暗化）、`router.back()` 关闭、刷新后落入独立页
- 验收：首页点卡片 URL 变为 `/movie/123` 但不跳页；直接访问 URL 显示独立详情页；浏览器前进后退表现正确

> **为什么这样做**：Netflix 式"点卡片不跳页"的本质是 URL 与 UI 解耦——URL 变化（可分享、可后退），视图层只叠加一层模态；"先独立页、后模态"两步走把 App Router 最难的 Parallel/Intercepting 概念拆成可回退的增量，风险可控。
> **好处**：分享链接直达详情、后退关闭模态符合直觉；同时一次项目展示两个高阶路由特性，含金量集中。
> **其他实现方式**：① 纯 state 控制模态（实现最简单，但 URL 不变、不可分享、刷新丢状态——正是原计划要避免的降级方案）；② 查询参数 `?movie=123` 驱动模态（可分享，但语义 URL 不如路径干净）；③ 引入第三方模态路由库（仍绕不开 intercepting 概念，不如原生）。

#### Day 12~14：详情页流式加载 + 骨架屏（约 6h）
- [ ] 详情页分区：`<Suspense>` 包裹——头部信息（直出）→ 演员表 → 相似推荐（流式）
- [ ] 三套骨架：CardSkeleton / DetailSkeleton / SearchSkeleton（布局尺寸与真实内容一致，防 CLS）
- [ ] 三种空/错误状态组件：EmptyState（无结果/空收藏）、ErrorState（网络错误，带重试按钮）
- [ ] 路由级 `error.tsx` + 根级 `error.tsx` + `not-found.tsx`，注错组件验证触发链
- 验收：节流 3G 下详情页先出文字后出推荐；注错后边界捕获并展示恢复入口

> **为什么这样做（Suspense 流式）**：流式 SSR 让响应首字节尽早返回，"先文字后推荐"是感知性能优化——慢网下用户 1 秒内看到标题而不是白屏。
> **好处**：骨架屏尺寸与真实内容像素级一致时 CLS < 0.1，直接改善 Lighthouse 分数；分段加载天然适配 RSC 数据模型。
> **其他实现方式**：① 整页 `loading.tsx`（一行代码搞定，但全屏骨架的感知等待更长）；② 纯客户端 spinner（放弃 SSR 流式能力）；③ 骨架做成模糊占位图/ shimmer 动画（观感差异，本质相同，可与骨架屏叠加）。
>
> **为什么这样做（分层 Error Boundary）**：RSC 数据获取失败若不捕获会整页白屏；根/路由/组件三级边界保证局部失败不扩散。
> **好处**：注错可验证、可复现；每个失败区都有重试入口，用户不会因单块数据挂掉而离开。
> **其他实现方式**：① 只做根级 error.tsx（粒度太粗，一个推荐区报错毁掉整页）；② react-error-boundary 库（本质相同的类组件封装，可选用）；③ 全局 toast 报错（只提示不兜底，解决不了白屏）。

### 第 3 周：收尾 + 详情页完整化

#### Day 15~17：详情页数据完整化（约 6h）
- [ ] 海报/背景图、评分（星级+人数）、类型标签、上映年份、时长
- [ ] 演员表横向滚动（头像 + 名字，滚动到头像加载）
- [ ] 相似推荐 CardRow 复用
- [ ] 收藏按钮（先接 localStorage 简版，IndexedDB 在 M4 替换）
- 验收：数据项齐全，详情页 Lighthouse 可访问性 ≥95

#### Day 18~21：首页聚合 + 响应式打磨（约 7h）
- [ ] 首页四条流：Trending / 热门电影 / 热门剧集 / Top Rated，各自独立缓存策略
- [ ] 服务端并行取数（`Promise.all` + 各自 `revalidate` 标签）
- [ ] 移动端纵列形态调优：卡片尺寸、间距、触摸目标 ≥44px
- 产出：M2 可演示完整浏览链路
- **里程碑自查**：拦截路由三种入口（点卡片/直链/刷新）行为全对？骨架屏三套齐？空状态三处齐？
- [ ] **阶段总结**：输出 `docs/summaries/02-核心页面.md`

## 4. 阶段三：搜索专项（第 4 周，Day 22~28）★核心亮点

#### Day 22：搜索状态机设计（约 3h）
- [ ] `useReducer` 定义状态机：`idle → typing → loading → success | error | empty`，附 `abort` 与 `stale` 标记
- [ ] 状态转移图写入代码注释 + README（面试讲解素材）
- 验收：纯函数 reducer 单测覆盖全部合法/非法转移

> **为什么这样做**：搜索至少有 6 个互斥状态和非法转移组合（如 error 之后直接 success、typing 中途取消），用多个 useState 布尔位会组合出"不可能状态"；useReducer 显式状态机让每个转移可枚举、可单测。
> **好处**：非法状态在类型层被排除（判别联合类型）；面试时能画出状态转移图，是本项目最好讲的设计之一。
> **其他实现方式**：① useState + 多个布尔标志（最常见写法，易出矛盾态，单测难覆盖）；② XState（状态机更完备、可视化更强，依赖较重，杀鸡用牛刀）；③ 复用 TanStack Query 的 status 字段（少写代码，但丢失 typing/loading 细分与 abort 语义）。

#### Day 23：防抖 + 竞态处理（约 3.5h）★面试高频
- [ ] `useDebouncedValue`（300ms）
- [ ] 每次请求前 `AbortController.abort()` 上一次；被取消的响应不得写入状态
- [ ] 迟到响应丢弃（比对请求序号，双保险）
- 验收：DevTools 网络面板：快速输入 5 个字符仅发出 1~2 个请求且只有一个未取消；单测模拟乱序响应结果正确

> **为什么这样做**：搜索竞态的根源是响应乱序到达——输入"abc"的响应比"ab"晚到，旧结果覆盖新结果就是用户可见的 bug；AbortController 从传输层取消过期请求，是治本方案。
> **好处**：不仅结果正确，被取消的响应不再消耗带宽与解析成本；请求序号比对作为双保险，单测可以确定性模拟乱序。
> **其他实现方式**：① 仅请求序号/时间戳比对丢弃迟到响应（实现最简单，但请求照样发出、资源照样消耗）；② TanStack Query 的 `cancelRefetch`/自动取消前序（封装现成，代价是失去手写讲解深度）；③ 用节流替代防抖（降低频率但不清除已发出的在途请求，竞态依旧）。

#### Day 24：结果渲染 + 高亮（约 3h）
- [ ] 结果列表：海报缩略 + 标题 + 年份 + 类型
- [ ] 关键词高亮（按 TMDB 返回原文位置切分，注意转义防 XSS）
- [ ] 键盘导航：↑↓ 选择 + Enter 跳转（无障碍加分）
- 验收：`dangerouslySetInnerHTML` 零使用；键盘可完整操作搜索

#### Day 25：搜索历史（约 2.5h）
- [ ] localStorage 存储（上限 10 条）+ 去重 + 单条删除 + 全清
- [ ] idle 态展示历史面板；点击历史直接触发搜索
- 验收：刷新后历史保留；重复搜索置顶不重复

> **为什么这样做**：历史记录数据量小（≤10 条纯字符串）、同步读写，localStorage 就是正确工具；IndexedDB 留给结构化大数据（收藏），不混用——按数据特征选存储是设计功底的体现。
> **好处**：零依赖、几行代码、同步 API 无异步复杂度。
> **其他实现方式**：① IndexedDB（对 10 条字符串属于过度设计）；② cookie（每次请求都会带上，浪费带宽且有容量限制）；③ 服务端存储（需要账号体系，超出项目范围）。

#### Day 26：URL 同步（约 2.5h）
- [ ] `useSearchParams` 驱动：输入即 `router.replace(?q=)`（防抖后写入）
- [ ] 直接访问 `?q=xxx` 服务端预取首屏结果；前进/后退联动输入框
- 验收：复制带 `?q=` 的链接给新窗口打开结果一致；后退能恢复上一次搜索词

> **为什么这样做**：`?q=` 让搜索结果从"一次性交互"升格为"有地址的页面"——可分享、可收藏、可前进后退，服务端还能按 q 预取首屏结果。
> **好处**：UX 与 SEO 双收益；URL 即状态，调试时刷新即复现任意搜索场景。
> **其他实现方式**：① 仅组件内 useState（不可分享、刷新即丢）；② hash 参数 `#q=xxx`（不进服务端、无 SEO 收益）；③ 手写 pushState/replaceState 管历史栈（容易与框架路由打架，没必要）。

#### Day 27~28：（选做）MeiliSearch 或收尾（约 5h，可砍）
- [ ] 方案 A：Docker 起 MeiliSearch，脚本导入 500 部热门影片，对比原生搜索的 typo 容错差异，README 记录倒排索引原理
- [ ] 方案 B（放弃 MeiliSearch 时）：补搜索单测覆盖 + 手机动效打磨
- 产出：M3
- **里程碑自查**：竞态测试通过？状态机单测全绿？`?q=` 分享可用？
- [ ] **阶段总结**：输出 `docs/summaries/03-搜索专项.md`

## 5. 阶段四：缓存与图片性能（第 5~6 周，Day 29~42）

### 第 5 周：三层缓存体系

#### Day 29~30：L1 服务端缓存（约 5h）
- [ ] 分类接口统一走 `fetch(cache: 'force-cache') + next.tags`
- [ ] 收藏/点赞等写操作触发 `revalidateTag` 标签化失效
- [ ] `lib/cache/keys.ts` 缓存 key 工厂统一管理，杜绝裸字符串
- 验收：二次访问首页 TTFB 明显下降（Network 面板对比记录）；revalidate 后数据更新

> **为什么这样做**：TMDB 数据变化频率是小时级，远低于访问频率；fetch cache + 标签化失效（ISR 语义）让多数请求命中缓存，同时保留"写后精准失效"的能力。
> **好处**：TTFB 与上游 API 配额消耗同时下降；`revalidateTag` 按 key 精准失效，不会牵连无关缓存；缓存 key 工厂杜绝裸字符串拼写不一致这类隐蔽 bug。
> **其他实现方式**：① `force-dynamic` 每次现取（永远最新、永远最慢、配额消耗最大）；② `unstable_cache` 手动包裹（能力等价但失去 ISR 语义表达）；③ 自建 Redis 层（运维成本远超本项目规模）。

#### Day 31~32：L2 客户端 TanStack Query（约 5h）
- [ ] 接入 Provider，`staleTime/gcTime` 按数据类型分级：详情 10min / 列表 5min / 搜索 0
- [ ] 搜索页与详情页改用 useQuery，验证 bfcache/回退秒开
- 验收：详情页 ↔ 首页往返不重新发请求（Network 佐证）

> **为什么这样做**：RSC 缓存只覆盖服务端取数；客户端导航后的组件重新挂载（搜索、收藏切换、页面往返）仍会重新发请求，需要客户端内存缓存层补位。
> **好处**：返回详情页秒开；同 key 请求自动去重；`staleTime/gcTime` 按数据类型分级是"精细缓存策略"的直接证据，README 可写成表格。
> **其他实现方式**：① SWR（同类方案，API 更简洁，DevTools 生态稍弱，二选一即可）；② 手写 Map 缓存 + 过期时间（重复造轮子，还要自己处理去重与失效）；③ 把接口数据塞进 Zustand（把服务器状态当客户端状态管理，缓存/去重/失效语义全部混乱，是常见反模式）。

#### Day 33~34：L3 本地 IndexedDB（约 5h）
- [ ] Dexie 建表：favorites、detailCache（离线可见的详情快照）
- [ ] Zustand store 与 IndexedDB 双写同步（store 为内存态，Dexie 为持久态）
- [ ] 收藏页从 Dexie 读取；离线模式下收藏与已缓存详情可浏览
- 验收：DevTools Offline 模式下收藏页完整可用；刷新不丢

> **为什么这样做**：收藏是结构化、可增长、需离线查询的数据，IndexedDB 是浏览器中唯一的持久化结构存储；Zustand 管内存态、Dexie 管持久态，双写分工边界清晰。
> **好处**：容量远超 localStorage 的 5MB 限制；可建索引做过滤/排序查询；为 PWA 离线体验直接铺路。
> **其他实现方式**：① localStorage 存 JSON 大对象（超 5MB 写入即失败，无索引查询，本项目收藏列表增长后必炸）；② RxDB / PouchDB（同步能力强大但对单机收藏是杀鸡用牛刀）；③ 上服务端数据库（需引入登录态，超出范围，可作为毕业后演进方向）。

### 第 6 周：图片性能 + 虚拟化

#### Day 35~36：图片优化基线（约 5h）
- [ ] 先测优化前数据：DevTools 记录首页图片总传输量、LCP（作为对比基线）
- [ ] 全面换 `next/image`：AVIF/WebP、`sizes` 按断点精确配置（移动 34vw / 平板 23vw / 桌面 17vw）
- [ ] 首屏第一排 `priority` + 其余懒加载 + `blurDataURL` 占位（用 TMDB 低清图生成）
- 验收：记录优化后数据，形成对比表初稿（目标：传输量降 60%+）

> **为什么这样做**：本项目 90% 的字节流量是海报图片，图片就是 LCP 的绝对主导因素；`sizes` 不写对时浏览器按视口全宽下载原图，产生 oversized images——这是多数"加了 next/image 还是慢"的根因。
> **好处**：AVIF/WebP 自动格式 + 精确 sizes + 首屏 priority + blur 占位四项叠加，通常带来 60%+ 传输量下降与 LCP/CLS 同步改善；优化前后数据可量化进 README。
> **其他实现方式**：① 原生 `<img loading="lazy">` + srcset 手配（控制力强，但失去按设备自动转格式的 CDN 能力）；② imgix / Cloudinary 等图片 CDN（能力强，收费且多一个依赖）；③ 自建 sharp 转换服务（面试可讲，运维成本高，性价比低）。

#### Day 37~38：无限滚动 + 虚拟化（约 5h）
- [ ] 搜索结果页改无限滚动（`useInfiniteQuery` + IntersectionObserver 哨兵）
- [ ] 收藏页超长列表接入 react-virtuoso（制造 1000+ 条数据压测）
- 验收：Performance 录制快速滚动，帧率稳定接近 60fps，截图进 README

> **为什么这样做**：无限滚动会让 DOM 无限增长，滚得越深掉帧越狠；虚拟化只渲染视口内节点，DOM 数量恒定，1 万条与 100 条滚动性能一致。
> **好处**：react-virtuoso 对动态高度（卡片海报比例不一、文字行数不同）支持最好，不用手动测量行高；帧率数据可直接进性能对比表。
> **其他实现方式**：① react-window（更轻量，但动态高度需自己测量，样板代码更多）；② CSS `content-visibility: auto`（零依赖的原生方案，Chrome 支持良好、Safari 兼容略窄，可作为补充甚至对比实验）；③ 传统分页按钮（无掉帧问题但体验老派，可作为降级 fallback）。

#### Day 39~42：性能数据固化 + 缓冲（约 8h）
- [ ] Lighthouse 四项（移动+桌面）前后对比、LCP/FCP/CLS 数值表
- [ ] 缓存体系架构图（mermaid）写入 README 草稿
- [ ] 本周缓冲：消化前序延期
- 产出：M4
- **里程碑自查**：三层缓存各自有验证证据？对比表数字齐全？虚拟化列表实测不掉帧？
- [ ] **阶段总结**：输出 `docs/summaries/04-缓存与图片性能.md`

## 6. 阶段五：打磨上线（第 7~8 周，Day 43~56）

### 第 7 周：PWA / SEO / 测试

#### Day 43~44：PWA（约 5h）
- [ ] serwist 接入：manifest + Service Worker（策略：静态资源 cache-first，TMDB 代理 network-first + 兜底缓存）
- [ ] 离线提示条（navigator.onLine 监听）
- 验收：Lighthouse PWA 检查通过；可安装；断网刷新收藏页可用

> **为什么这样做**：PWA 是 L3 本地缓存的价值放大器——收藏和已缓存详情在断网下依然可用，"可安装 + 离线"构成类原生体验卖点；serwist 是 next-pwa 停更后的主流继任者，与 App Router 集成更现代。
> **好处**：Service Worker 缓存策略（静态资源 cache-first、API network-first + 兜底）本身就是可讲解的缓存分层实践。
> **其他实现方式**：① next-pwa（文档多但已停止维护，新项目不建议）；② 完全手写 Service Worker（学习价值最高、踩坑最多，时间富余可尝试）；③ Workbox 原生（serwist 的底层，更通用但样板代码更多）。

#### Day 45~46：SEO（约 5h）
- [ ] 详情页 `generateMetadata` 动态 OG（标题/描述/海报图）
- [ ] JSON-LD `VideoObject` 结构化数据
- [ ] `sitemap.ts` 按热门影片生成（构建期取 top 500）
- [ ] `robots.ts`
- 验收：Rich Results Test 通过；`/sitemap.xml` 可访问

> **为什么这样做**：详情页是分享与搜索的主要落地页，动态 metadata/OG 决定分享卡片观感；JSON-LD `VideoObject` 让评分星星直接出现在 Google 结果里（富摘要），是纯数据标注换 CTR 的高性价比投入。
> **好处**：sitemap 按 top 500 生成让收录有重点；App Router 的 `generateMetadata` 让 SEO 与服务端数据天然同源，无需额外请求。
> **其他实现方式**：① 不做 SEO（功能站等于隐身，且丢掉一个免费加分项）；② satori 动态生成 OG 分享图（视觉效果更佳，可作为后续加分项）；③ 构建期 prerender 全部影片页（构建时间爆炸，取 top 500 是务实折中）。

#### Day 47~49：测试补齐（约 6h）
- [ ] 单测：搜索状态机全转移、SDK zod schema、缓存 key、收藏 repo
- [ ] E2E（Playwright）：搜索 → 点卡片 → 模态 → 收藏 → 刷新验证持久化
- [ ] CI 增加 E2E job
- 验收：本地与 CI 双绿

> **为什么这样做**：测试资源有限时按"性价比"投放——搜索状态机与竞态是纯逻辑，单测成本最低、回归价值最高；E2E 只保一条主链路（搜索→模态→收藏）而非追求覆盖率。
> **好处**：M4 换缓存层、M5 接 PWA 这类重构有回归保障；CI 里的 E2E job 让"改坏主链路"在合并前就被发现。
> **其他实现方式**：① Jest（成熟稳定，但 Vitest 与 TS/ESM 生态更契合、跑得更快）；② Cypress（录制体验好，但多标签/多浏览器能力弱于 Playwright）；③ Storybook 交互测试（补 UI 组件层，项目后期可作为补充）。

### 第 8 周：README 与发布

#### Day 50~53：README 制作（约 7h）
- [ ] 录制 GIF：模态详情交互 + 搜索高亮 + 无限滚动
- [ ] 架构图（App Router 结构 + 数据流）、三层缓存体系图
- [ ] 性能对比表（含测量的环境说明，保证可复现）
- [ ] 选型说明：为什么不用 Redux / 为什么 TanStack Query / 为什么 MeiliSearch（或为何砍掉）
- [ ] 本地运行指南（环境变量、代理配置说明）
- 验收：找一位同行仅凭 README 能跑起项目

#### Day 54~56：上线与终检（约 6h）
- [ ] Vercel 生产环境变量配置、代理 BASE_URL 配置
- [ ] 终检走查“含金量自查清单”12 项逐条打勾
- [ ] **阶段总结**：输出 `docs/summaries/05-上线打磨.md`，并汇总五篇总结生成 `docs/summaries/README.md` 索引
- [ ] 整理 commit 历史（确保规范、无 `fix: 修复` 类水提交混入关键演进）
- 产出：M5 正式上线

## 7. 每周固定动作（不计入任务）

1. 周五跑一次 Lighthouse 记录曲线（留档，最终对比表素材）
2. 每个 task 块结束即 commit，格式 `feat(scope): ...` / `perf(scope): ...`
3. 周末 30 分钟回填进度：勾选本文档 + 记录延期原因与调整
4. 里程碑完成当日：按第 8 节机制写阶段总结，提交到 `docs/summaries/`

## 8. 阶段总结机制（每个里程碑完成后强制执行）

**触发时机**：M1~M5 每个里程碑验收通过后 30 分钟内，趁记忆新鲜输出；时间计入当日任务块，不额外加班。

**保存位置**：`docs/summaries/`（项目文档目录），命名 `01-工程地基.md` ~ `05-上线打磨.md`；全部完成后生成 `docs/summaries/README.md` 索引，面试前只看索引即可完成复习。

**文档模板**：直接复制 `docs/summaries/_TEMPLATE-阶段总结.md`，六个固定板块——

1. **关键步骤回顾**：表格列出本阶段关键步骤 + 为什么这样做（从本计划各步骤的三层说明提炼）+ 落地文件路径
2. **知识点清单**：本阶段新掌握的概念，每条一句话结论 + 代码出处
3. **面试重点问答**：3~6 组 Q&A，每问含标准答案 + 可能的追问链
4. **踩坑与解决**：问题 / 现象 / 根因 / 解法 四列表格
5. **量化数据**：本阶段产生的性能或行为数据（为最终 README 对比表攒素材）
6. **遗留问题**：本阶段的技术欠债及对下阶段的影响判断

**各阶段面试问答主题指引**（写总结时按此选题，避免空泛）：

| 阶段 | 必写的面试问答主题 |
|---|---|
| 01 工程地基 | 为什么在 API 边界做 zod 校验 / Key 为什么必须走服务端代理 / CSS 变量与 `dark:` 前缀方案的取舍 |
| 02 核心页面 | Parallel/Intercepting 路由的工作原理 / RSC 与流式渲染的关系 / 骨架屏如何防 CLS / Error Boundary 分层策略 |
| 03 搜索专项 | 防抖 + 竞态的完整方案 / 为什么用 useReducer 而非 useState / 搜索状态机转移图 / URL 即状态的设计 |
| 04 缓存性能 | 三层缓存各自的失效策略 / staleTime 如何分级 / `sizes` 不配会怎样 / 虚拟化为什么能保帧率 |
| 05 上线打磨 | SW 缓存策略的选择依据 / JSON-LD 富摘要原理 / 测试资源的投放策略 |

**质量红线**：面试问答必须基于项目真实实现作答（引用具体文件、行号、实测数据），禁止背书式泛泛而谈；每篇总结不超过 300 行——超限说明没有提炼，只做了罗列。

## 9. 关键风险的前置动作（提前到对应天）

| 风险 | 前置动作 | 安排在天 |
|---|---|---|
| TMDB 国内访问不稳 | Day 5 SDK 封装时即实现重试+超时；Day 4 先验证代理镜像可用性 | Day 4~5 |
| Key 泄露 | 代理路由 Day 5 就位，全程不出现客户端直连 | Day 5 |
| 拦截路由调试难 | Day 10 严格“先独立页后模态”两步走，Day 10 只交付独立页 | Day 10~11 |
| 范围蔓延 | Day 27 前做 MeiliSearch go/no-go 决策，默认砍 | Day 27 |
| 骨架屏 CLS | 骨架尺寸须与真实内容像素级一致，验收含 CLS < 0.1 | Day 12~14 |

## 10. 与原计划的差异说明

- 原计划“阶段二”的骨架屏/空状态/错误边界从第 2~3 周压缩为 Day 12~14 集中交付，避免打磨项无限拖延
- 收藏功能拆两步：Day 16 localStorage 简版保链路完整 → Day 33~34 IndexedDB 正式版（降低早期阻塞）
- 性能“前后对比”明确要求 Day 36 先测基线再优化，否则无对比数据
- 新增每周固定动作与里程碑自查，防止 6~8 周周期后段失速
