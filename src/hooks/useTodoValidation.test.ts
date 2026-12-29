import { describe, expect, it } from "vitest";
import {
  MAX_TODO_CONTENT_LENGTH,
  MAX_TODO_TITLE_LENGTH,
  validateTodoForm,
} from "./useTodoValidation";

describe("validateTodoForm", () => {
  it("空文字や空白のみのタイトルは送信不可になる", () => {
    const emptyResult = validateTodoForm("", "");
    expect(emptyResult.trimmedTitle).toBe("");
    expect(emptyResult.titleError).toBe("");
    expect(emptyResult.isSubmitDisabled).toBe(true);

    const spacesResult = validateTodoForm("   ", "メモ");
    expect(spacesResult.trimmedTitle).toBe("");
    expect(spacesResult.isSubmitDisabled).toBe(true);
  });

  it("前後の空白をtrimしたタイトルで送信可能になる", () => {
    const result = validateTodoForm("  買い物  ", "牛乳");
    expect(result.trimmedTitle).toBe("買い物");
    expect(result.titleError).toBe("");
    expect(result.contentError).toBe("");
    expect(result.isSubmitDisabled).toBe(false);
  });

  it("タイトル30文字・内容100文字ちょうどは許容される", () => {
    const maxTitle = "あ".repeat(MAX_TODO_TITLE_LENGTH);
    const maxContent = "い".repeat(MAX_TODO_CONTENT_LENGTH);

    const result = validateTodoForm(maxTitle, maxContent);
    expect(result.titleError).toBe("");
    expect(result.contentError).toBe("");
    expect(result.isSubmitDisabled).toBe(false);
  });

  it("タイトル・内容が上限を超えるとエラー文言が返り送信不可になる", () => {
    const overTitle = "a".repeat(MAX_TODO_TITLE_LENGTH + 1);
    const overContent = "b".repeat(MAX_TODO_CONTENT_LENGTH + 1);

    const result = validateTodoForm(overTitle, overContent);
    expect(result.titleError).toBe("タイトルは30文字以内で入力してください");
    expect(result.contentError).toBe("内容は100文字以内で入力してください");
    expect(result.isSubmitDisabled).toBe(true);
  });

  it("内容だけが上限超過でも送信不可になる", () => {
    const overContent = "x".repeat(MAX_TODO_CONTENT_LENGTH + 1);
    const result = validateTodoForm("有効なタイトル", overContent);

    expect(result.titleError).toBe("");
    expect(result.contentError).toBe("内容は100文字以内で入力してください");
    expect(result.isSubmitDisabled).toBe(true);
  });
});