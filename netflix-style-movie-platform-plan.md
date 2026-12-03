# 项目三：Netflix 风格影视搜索平台开发计划

> 定位：容易落地、适合打磨搜索/路由/性能/缓存基本功，做深后含金量高
> 目标周期：6~8 周（每周 10~15 小时）
> 数据源：TMDB API（免费、数据全、海报高清）

## 1. 项目概述

Netflix 风格的影视发现平台：多行横向滚动卡片流、智能搜索、影片详情页、个人收藏。重点不在功能多，而在把 **搜索体验、路由设计、图片性能、缓存策略** 做到教科书级深度。

### 深度方向（决定含金量，不是堆功能）
1. **搜索深度**：防抖 + 请求竞态处理 + 拼音/模糊匹配 + 搜索历史 + 高亮
2. **缓存深度**：多层缓存体系（HTTP Cache / SWR / IndexedDB 离线收藏）
3. **图片性能**：懒加载 + 响应式图片 + 滚动虚拟化，10 万级列表不卡
4. **路由深度**：并行路由 + 拦截路由实现"点卡片不出页面"的模态详情（Netflix 同款交互）

## 2. 技术选型及理由

| 类别 | 选型 | 理由 |
|---|---|---|
| 框架 | Next.js 15 (App Router) | Parallel/Intercepting Routes 是本项目路由亮点的关键 |
| 语言 | TypeScript strict | 类型安全 |
| 数据 | TanStack Query + Next 内置缓存 | 双层缓存：服务端 revalidate + 客户端 SWR |
| 状态 | Zustand | 收藏夹等轻量客户端状态 |
| 样式 | Tailwind CSS + CSS Variables | 深色模式优先设计（Netflix 本身就是深色主题） |
| 搜索 | MeiliSearch（自托管）或 TMDB search | 进阶：自托管搜索服务，讲倒排索引 |
| 存储 | IndexedDB (Dexie.js) | 离线收藏，PWA 基础 |
| 测试 | Vitest + Playwright | 单测 + E2E |
| 部署 | Vercel | 图片优化服务 + Edge 缓存 |

**选型说明文档**：为什么不用 Redux / 为什么 TanStack Query 而非纯 fetch / 为什么 MeiliSearch 而非 ES（轻量、开箱即用、面向前端搜索场景）。

## 3. 功能范围

### MVP（P0）
1. 首页多分类横向卡片流（热门/电影/剧集/推荐），hover 预览效果
2. 影片详情页：海报、简介、评分、演员表、相似推荐
3. 智能搜索：防抖 300ms、结果高亮、无结果空状态、历史记录
4. 收藏功能：本地持久化（IndexedDB），收藏页
5. Netflix 式模态详情：首页点卡片 URL 变化但背景页保留（拦截路由）

### 加分项（P1）
6. 无限滚动 + 虚拟化列表（列表性能专项）
7. PWA：可安装、离线收藏、网络断开提示
8. 多语言 i18n（中英切换）
9. AI 推荐：基于收藏记录生成个性化推荐（可选，与项目一呼应）

## 4. 分阶段开发计划

### 阶段一：工程地基与设计系统（第 1 周）
- [ ] Next.js 初始化、TS strict、ESLint/Prettier/Husky/commitlint
- [ ] 设计系统：深色主题 CSS 变量、间距/圆角/阴影 tokens
- [ ] 响应式布局：移动端单列纵向 / 桌面横向滚动卡片流（Netflix 双形态布局）
- [ ] TMDB API 封装：类型化的 SDK 层（zod 校验响应，非信任 API 数据）
- [ ] Conventional Commits 起步

### 阶段二：核心页面（第 2~3 周）
- [ ] 首页卡片流：横向滚动容器（scroll-snap）、hover 放大预览、边缘渐隐
- [ ] **Parallel + Intercepting Routes**：首页点卡片 → 模态详情，直达 URL → 独立详情页
- [ ] 详情页：RSC 直出 + Suspense 分段流式加载（先文字后推荐区）
- [ ] 骨架屏：卡片骨架、详情页骨架、搜索结果骨架（三套）
- [ ] 空状态：搜索无结果、收藏为空、网络错误三种
- [ ] Error Boundary：根级 + 路由级 error.tsx + 全局 not-found.tsx

### 阶段三：搜索专项（第 4 周）——核心亮点周
- [ ] 防抖搜索 + **AbortController 取消过期请求**（竞态处理，面试高频）
- [ ] useReducer 管理搜索状态机：idle → typing → loading → success / error / empty
- [ ] 搜索历史：localStorage + 去重 + 热词
- [ ] 进阶（选做）：TMDB 数据导入 MeiliSearch，实现错别字容错（typo tolerance）与中文分词搜索，README 写清倒排索引原理
- [ ] URL 同步：`?q=` 参数驱动搜索，可分享、可前进后退

### 阶段四：缓存与图片性能（第 5~6 周）——核心亮点周
- [ ] **三层缓存体系**（README 画架构图）：
  - L1 服务端：fetch cache + revalidate 标签化失效（ISR）
  - L2 客户端：TanStack Query staleTime/gcTime 精细配置
  - L3 本地：IndexedDB 收藏与详情页离线缓存
- [ ] **图片性能**：
  - next/image + AVIF/WebP 自动格式
  - sizes 属性精确匹配响应式断点，杜绝 oversized images
  - 首屏 poster priority，其余懒加载 + 模糊占位（blurDataURL）
  - 优化前后对比：图片总传输量、LCP
- [ ] 无限滚动 + 虚拟化：react-virtuoso，长列表滚动 60fps
- [ ] **性能前后对比表**（量化进 README）：
  - Lighthouse 四项分数前后对比
  - LCP / FCP / CLS 前后数值
  - 图片传输量前后（如 8.2MB → 1.4MB）
  - 快速滑动时的掉帧对比

### 阶段五：打磨上线（第 7~8 周）
- [ ] PWA：manifest + Service Worker（serwist），收藏离线可用
- [ ] SEO：详情页动态 metadata（标题/描述/海报 OG）、sitemap 按热门影片生成、结构化数据 JSON-LD（VideoObject，搜索结果富摘要）
- [ ] 测试：搜索状态机单测、E2E 主链路（搜索→点卡片→模态→收藏）
- [ ] README：GIF 演示、架构图、缓存体系图、性能对比表、选型说明、本地运行指南
- [ ] 部署 Vercel + 演示账号/环境变量说明

## 5. "含金量"自查清单

| 项目 | 要求 | 验收方式 |
|---|---|---|
| TypeScript | API SDK 全类型化，strict 无 any | tsc --noEmit |
| 响应式 | 移动纵列 / 桌面卡片流双形态 | 375px 截图 |
| 深色模式 | 深色为默认 + 可切换浅色 | 切换验证 |
| 错误边界 | 根/路由/组件三级 | 注错验证 |
| 加载状态 | 全部 mutation 与查询有反馈 | 逐项检查 |
| 空状态 | 搜索/收藏/网络三类 | 清数据验证 |
| 骨架屏 | 三套骨架 + 流式加载 | 节流 3G |
| 性能优化 | 图片 + 虚拟化 + 三层缓存 | 对比表数据 |
| SEO | metadata + OG + sitemap + JSON-LD | 富摘要测试 |
| README | 架构图 + 缓存体系 + 性能对比 | 他人可复现 |
| 在线 Demo | Vercel 可访问 | URL |
| Git 记录 | 规范提交 120+ | 提交历史 |

## 6. 风险与应对
- **TMDB 国内访问不稳**：SDK 层统一封装 + 请求重试 + 缓存兜底；README 说明需配置代理镜像 BASE_URL
- **API Key 泄露**：服务端 Route Handler 代理转发，Key 不进前端 bundle（安全加分点）
- **拦截路由调试难**：先做通独立详情页，再叠加模态，分层推进
- **范围蔓延**：MeiliSearch 和 AI 推荐都是可砍项，P0 优先保性能数据完整
