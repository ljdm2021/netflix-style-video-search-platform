import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // e2e 用例由 Playwright 执行（npm run test:e2e），vitest 只跑单元测试
    exclude: ["**/node_modules/**", "tests/e2e/**"],
  },
});
