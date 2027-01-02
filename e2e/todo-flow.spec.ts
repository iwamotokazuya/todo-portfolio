import { expect, test } from "@playwright/test";

test.describe("Todo アプリ E2E", () => {
  test("未登録ユーザーでログイン失敗し、登録ダイアログの開閉とリセットができる", async ({ page }) => {
    await page.goto("/");

    await page.getByPlaceholder("ユーザー名を入力").fill("unknownuser");
    await page.getByPlaceholder("パスワードを入力").fill("password123");
    await page.getByRole("button", { name: "ログイン" }).click();

    await expect(
      page.getByText("ユーザーIDまたはパスワードが正しくありません")
    ).toBeVisible();

    await page.getByText("新規アカウント登録はこちら").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByPlaceholder("ユーザー名を入力").fill("tempuser");
    await page.getByRole("button", { name: "閉じる" }).click();

    await page.getByText("新規アカウント登録はこちら").click();
    await expect(
      page.getByRole("dialog").getByPlaceholder("ユーザー名を入力")
    ).toHaveValue("");
  });
});