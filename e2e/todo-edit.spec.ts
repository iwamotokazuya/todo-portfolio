import { expect, test } from "@playwright/test";

test.describe("Todo編集フロー", () => {
  test("編集ボタンから既存データが入ったダイアログが開き、変更が一覧に反映される", async ({ page }) => {
    const originalTitle = `E2E編集前_${Date.now()}`;
    const updatedTitle = `E2E編集後_${Date.now()}`;

    await page.goto("/");
    await page.getByPlaceholder("ユーザー名を入力").fill("testuser");
    await page.getByPlaceholder("パスワードを入力").fill("password123");
    await page.getByRole("button", { name: "ログイン" }).click();
    await expect(page.getByText("ログインしました。")).toBeVisible();

    // 作成
    await page.getByRole("button", { name: /新規登録/ }).click();
    const createDialog = page.getByRole("dialog", { name: "新規TODO作成" });
    await createDialog.getByRole("textbox").first().fill(originalTitle);
    await createDialog.getByRole("button", { name: "登録する" }).click();
    await expect(page.getByText(originalTitle)).toBeVisible();

    // 編集ダイアログを開く
    const row = page.locator("tr, [role='row']", { hasText: originalTitle }).first();
    await row.getByRole("button", { name: /編集/ }).click();

    const editDialog = page.getByRole("dialog");
    await expect(editDialog).toBeVisible();
    const titleInput = editDialog.getByRole("textbox").first();
    await expect(titleInput).toHaveValue(originalTitle);

    // 更新して保存
    await titleInput.fill(updatedTitle);
    await editDialog.getByRole("button", { name: /保存|更新/ }).click();

    await expect(page.getByText(updatedTitle)).toBeVisible();
    await expect(page.getByText(originalTitle)).toBeHidden();
  });
});