import { defineConfig, devices } from "@playwright/test";

/**
 * E2E 配置（M5 Day 47~49）：
 * - mock TMDB + next start 双 webServer，全链路确定性，不依赖真实 Key
 * - 应用使用 3100 端口，避免与本地 dev server（3000）冲突
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false, // 主链路共享 IndexedDB（Dexie）数据，串行执行避免互染
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "node tests/e2e/mock-tmdb.mjs",
      url: "http://127.0.0.1:8788/3/movie/550",
      reuseExistingServer: true,
      timeout: 10_000,
    },
    {
      command: "npm run start",
      url: "http://127.0.0.1:3100",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        PORT: "3100",
        TMDB_API_KEY: "e2e-mock-key",
        // 官方默认地址含 /3 前缀（client.ts DEFAULT_BASE_URL），mock 路径与之对齐
        TMDB_BASE_URL: "http://127.0.0.1:8788/3",
        NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3100",
      },
    },
  ],
});
