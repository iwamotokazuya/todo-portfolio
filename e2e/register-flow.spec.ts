import { expect, test } from "@playwright/test";

test.describe("新規ユーザー登録", () => {
  test("既存ユーザー名を入力するとエラーが表示されダイアログが開いたままになる", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByText("新規アカウント登録はこちら").click();

    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder("ユーザー名を入力").fill("testuser");
    await dialog.getByPlaceholder("パスワードを入力").fill("password123");
    await dialog.getByRole("button", { name: "登録" }).click();

    await expect(
      page.getByText("このユーザー名はすでに使用されています。")
    ).toBeVisible();
    await expect(dialog).toBeVisible();
  });

  test("未登録ユーザーを登録するとトーストが表示されログイン画面に戻る", async ({ page }) => {
    const uniqueUser = `e2e${Date.now().toString().slice(-8)}`;

    await page.goto("/");
    await page.getByText("新規アカウント登録はこちら").click();

    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder("ユーザー名を入力").fill(uniqueUser);
    await dialog.getByPlaceholder("パスワードを入力").fill("password123");
    await dialog.getByRole("button", { name: "登録" }).click();

    await expect(
      page.getByText("ユーザー登録が完了しました。ログインしてください。")
    ).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("heading", { name: "ログイン" })).toBeVisible();
  });
});