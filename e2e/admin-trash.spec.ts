import { expect, test, type Page } from "@playwright/test";

async function selectFilter(page: Page, label: string) {
  const trigger = page.getByRole("button", {
    name: /現在の残っているタスク|完了したタスク|削除したタスク/,
  });
  await trigger.click();
  await page
    .getByRole("menuitem", { name: label })
    .or(page.getByRole("option", { name: label }).or(page.getByText(label, { exact: true })))
    .first()
    .click();
}

test.describe("管理者の削除済みタスク操作", () => {
  test("復元で残タスクに戻り、完全消去の確認ダイアログ（戻る/完全消去）が機能する", async ({ page }) => {
    const adminUser = process.env.E2E_ADMIN_USERNAME ?? "adminuser";
    const adminPass = process.env.E2E_ADMIN_PASSWORD ?? "password123";
    const title = `E2Eゴミ箱_${Date.now()}`;

    await page.goto("/");
    await page.getByPlaceholder("ユーザー名を入力").fill(adminUser);
    await page.getByPlaceholder("パスワードを入力").fill(adminPass);
    await page.getByRole("button", { name: "ログイン" }).click();
    await expect(page.getByText("ログインしました。")).toBeVisible();

    // 作成 → 削除してゴミ箱へ
    await page.getByRole("button", { name: /新規登録/ }).click();
    const createDialog = page.getByRole("dialog", { name: "新規TODO作成" });
    await createDialog.getByRole("textbox").first().fill(title);
    await createDialog.getByRole("button", { name: "登録する" }).click();
    await expect(page.getByText(title)).toBeVisible();

    const activeRow = page.locator("tr, [role='row']", { hasText: title }).first();
    await activeRow.getByRole("button", { name: /削除/ }).click();
    const deleteDialog = page.getByRole("dialog");
    await deleteDialog.getByRole("button", { name: /^削除$/ }).click();
    await expect(page.getByText(title)).toBeHidden();

    // 「削除したタスク」へ移動して復元
    await selectFilter(page, "削除したタスク");
    const deletedRow = page.locator("tr, [role='row']", { hasText: title }).first();
    await expect(deletedRow).toBeVisible();
    await deletedRow.getByRole("button", { name: /復元/ }).click();
    await expect(page.getByText(title)).toBeHidden();

    // 残タスクに戻っていることを確認 → 再度削除 → 完全消去（戻る → 完全消去）
    await selectFilter(page, "現在の残っているタスク");
    await expect(page.getByText(title)).toBeVisible();

    const rowAgain = page.locator("tr, [role='row']", { hasText: title }).first();
    await rowAgain.getByRole("button", { name: /削除/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: /^削除$/ }).click();

    await selectFilter(page, "削除したタスク");
    const trashRow = page.locator("tr, [role='row']", { hasText: title }).first();
    await trashRow.getByRole("button", { name: /完全消去/ }).click();

    const hardDialog = page.getByRole("dialog");
    await hardDialog.getByRole("button", { name: "戻る" }).click();
    await expect(page.getByText(title)).toBeVisible();

    await trashRow.getByRole("button", { name: /完全消去/ }).click();
    await hardDialog.getByRole("button", { name: /完全消去/ }).click();
    await expect(page.getByText(title)).toBeHidden();
  });
});