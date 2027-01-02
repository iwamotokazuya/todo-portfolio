import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, username: string, password: string) {
  await page.goto("/");
  await page.getByPlaceholder("ユーザー名を入力").fill(username);
  await page.getByPlaceholder("パスワードを入力").fill(password);
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page.getByText("ログインしました。")).toBeVisible();
}

async function openFilterMenu(page: Page) {
  const trigger = page.getByRole("button", { name: "現在の残っているタスク" });
  await expect(trigger).toBeVisible();
  await trigger.click();

  const popup = page.getByRole("menu").or(page.getByRole("listbox"));
  await expect(popup).toBeVisible();
  return popup;
}

test.describe("権限による表示切り替え", () => {
  test("一般ユーザーはドロップダウンに「削除したタスク」が表示されない", async ({ page }) => {
    await login(page, "testuser", "password123");

    const popup = await openFilterMenu(page);
    await expect(popup.getByText("削除したタスク")).toHaveCount(0);
  });

  test("管理者はドロップダウンに「削除したタスク」が表示される", async ({ page }) => {
    const adminUser = process.env.E2E_ADMIN_USERNAME ?? "adminuser";
    const adminPass = process.env.E2E_ADMIN_PASSWORD ?? "password123";

    await login(page, adminUser, adminPass);

    const popup = await openFilterMenu(page);
    await expect(popup.getByText("削除したタスク")).toBeVisible();
  });
});