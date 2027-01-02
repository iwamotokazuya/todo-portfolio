import { expect, test, type Page } from "@playwright/test";

async function selectFilter(page: Page, label: string) {
  const trigger = page.getByRole("button", {
    name: /現在の残っているタスク|完了したタスク|削除したタスク/,
  });
  await trigger.click();

  const option = page.getByRole("menuitem", { name: label }).or(
    page.getByRole("option", { name: label }).or(page.getByText(label, { exact: true }))
  );
  await option.first().click();
}

test.describe("Todo CRUDと状態移動", () => {
  test("作成・完了・未完了戻し・削除確認ダイアログ（戻る/削除）ができる", async ({ page }) => {
    const title = `E2Eタスク_${Date.now()}`;

    await page.goto("/");
    await page.getByPlaceholder("ユーザー名を入力").fill("testuser");
    await page.getByPlaceholder("パスワードを入力").fill("password123");
    await page.getByRole("button", { name: "ログイン" }).click();
    await expect(page.getByText("ログインしました。")).toBeVisible();

    // 新規作成
    await page.getByRole("button", { name: /新規登録/ }).click();
    const dialog = page.getByRole("dialog", { name: "新規TODO作成" });
    await expect(dialog).toBeVisible();

    // タイトル欄は <paragraph> と並んだ最初の textbox
    const titleInput = dialog.getByRole("textbox").first();
    await titleInput.fill(title);

    const submitButton = dialog.getByRole("button", { name: "登録する" });
    await expect(submitButton).toBeEnabled();
    await submitButton.click();
    await expect(page.getByText(title)).toBeVisible();

    // 完了 → 「完了したタスク」へ移動
    const row = page.locator("tr, [role='row']", { hasText: title }).first();
    await row.getByRole("button", { name: /完了/ }).click();
    await expect(page.getByText(title)).toBeHidden();

    await selectFilter(page, "完了したタスク");
    await expect(page.getByText(title)).toBeVisible();

    // 未完了に戻す → 「現在の残っているタスク」へ戻る
    const completedRow = page.locator("tr, [role='row']", { hasText: title }).first();
    await completedRow.getByRole("button", { name: /未完了/ }).click();
    await selectFilter(page, "現在の残っているタスク");
    await expect(page.getByText(title)).toBeVisible();

    // 削除確認ダイアログ（戻る → 残る、削除 → 消える）
    const activeRow = page.locator("tr, [role='row']", { hasText: title }).first();
    await activeRow.getByRole("button", { name: /削除/ }).click();

    const confirmDialog = page.getByRole("dialog");
    await expect(confirmDialog.getByText("本当にこのタスクを削除しますか？")).toBeVisible();
    await confirmDialog.getByRole("button", { name: "戻る" }).click();
    await expect(page.getByText(title)).toBeVisible();

    await activeRow.getByRole("button", { name: /削除/ }).click();
    await confirmDialog.getByRole("button", { name: /^削除$/ }).click();
    await expect(page.getByText(title)).toBeHidden();
  });
});