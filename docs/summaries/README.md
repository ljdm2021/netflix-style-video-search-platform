# 阶段总结索引

按里程碑推进的教学向项目，每阶段验收通过后输出总结（关键步骤 / 知识点 / 面试问答 / 踩坑 / 量化数据 / 遗留）。

| 里程碑            | 总结                                         | 核心内容                                                                                                            |
| ----------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| M1 工程地基       | [01-工程地基.md](01-工程地基.md)             | 质量门禁先行（Husky/commitlint/CI）、设计 tokens、TMDB SDK（zod 边界校验 + Key 代理）、双形态布局                   |
| M2 核心页面       | [02-核心页面.md](02-核心页面.md)             | Parallel + Intercepting Routes 模态详情、Suspense 流式加载、三套骨架屏、三级 Error Boundary                         |
| M3 搜索专项       | [03-搜索专项.md](03-搜索专项.md)             | useReducer 状态机、防抖 + AbortController/序号双竞态保险、关键词高亮、搜索历史、`?q=` URL 即状态、MeiliSearch NO-GO |
| M4 缓存与图片性能 | [04-缓存与图片性能.md](04-缓存与图片性能.md) | 三层缓存（key 工厂 / TanStack Query 分级 / Dexie+Zustand）、sizes 断点 + blur、无限滚动 + 虚拟化                    |
| M5 上线打磨       | [05-上线打磨.md](05-上线打磨.md)             | 手写 Service Worker（Turbopack 取舍）、JSON-LD + sitemap + robots、mock TMDB 全链路 E2E、README                     |

## 贯穿五篇的主线问题

1. **外部系统边界怎么防**：zod 运行时校验（M1）→ 客户端代理响应同 schema 复用（M3）→ E2E mock 反向验证 schema（M5）
2. **状态放哪里**：服务器状态（RSC + 三层缓存）与客户端状态（收藏 = Zustand 投影 + Dexie 真相）严格分治（M2/M4）
3. **竞态与失效**：搜索竞态双保险（M3）与缓存失效语义（tag 失效 / staleTime / SW 版本淘汰）是同一问题的两面（M3/M4/M5）
4. **构建期不确定性**：无 Key 构建（sitemap 降级、首页 force-dynamic）是"构建期外部依赖必须有优雅降级"的实证（M5）
