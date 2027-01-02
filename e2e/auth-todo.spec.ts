import { expect, test } from "@playwright/test";

test.describe("認証とTodo画面", () => {
  test("登録済みユーザーでログインでき、Todo画面へ遷移する", async ({ page }) => {
    await page.goto("/");

    await page.getByPlaceholder("ユーザー名を入力").fill("testuser");
    await page.getByPlaceholder("パスワードを入力").fill("password123");
    await page.getByRole("button", { name: "ログイン" }).click();

    const notifications = page.getByRole("region", { name: /Notifications/i });
    await expect(notifications.getByText("ログインしました。")).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("button", { name: /新規登録/ })).toBeVisible();
  });
});