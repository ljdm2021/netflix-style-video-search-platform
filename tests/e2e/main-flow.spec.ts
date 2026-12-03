import { expect, test } from "@playwright/test";

/**
 * 主链路 E2E（M5 Day 47~49）：搜索 → 卡片 → 模态 → 收藏 → 刷新持久化。
 * 全链路数据来自本地 mock TMDB，不依赖真实 Key。
 */

test("主链路：浏览 → 搜索 → 模态收藏 → 刷新持久化 → 收藏页", async ({ page }) => {
  // 1. 首页卡片流渲染 mock 数据
  await page.goto("/");
  const card = page.getByRole("link").filter({ hasText: "Fight Club" }).first();
  await expect(card).toBeVisible();

  // 2. 点卡片 → 拦截路由模态（URL 变为 /movie/550 但不跳页）
  await card.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/movie\/550$/);
  await expect(dialog.getByText("Mischief. Mayhem. Soap.")).toBeVisible();

  // 3. 收藏
  await dialog.getByRole("button", { name: "收藏", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "已收藏" })).toBeVisible();

  // 4. Esc 关闭模态回到首页（软导航，URL 回退）
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);

  // 5. 搜索：输入防抖后下拉出现 mock 结果
  const input = page.getByRole("combobox", { name: "搜索电影或剧集" });
  await input.click();
  await input.fill("fight");
  const option = page.getByRole("option").filter({ hasText: "Fight Club" });
  await expect(option).toBeVisible();

  // 6. Enter 提交 → /search?q= 结果页
  await input.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=/);
  await expect(
    page.getByRole("link").filter({ hasText: "Fight Club" }).first(),
  ).toBeVisible();

  // 7. 刷新验证收藏持久化：直达独立详情页仍显示已收藏
  await page.goto("/movie/550");
  await expect(page.getByRole("button", { name: "已收藏" })).toBeVisible();

  // 8. 收藏页从 Dexie 读取
  await page.goto("/favorites");
  await expect(page.getByText("我的收藏")).toBeVisible();
  await expect(page.getByRole("link").filter({ hasText: "Fight Club" })).toBeVisible();
});
