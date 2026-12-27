export const MAX_TODO_TITLE_LENGTH = 30;
export const MAX_TODO_CONTENT_LENGTH = 100;

export type TodoValidationResult = {
  trimmedTitle: string;
  titleError: string;
  contentError: string;
  isSubmitDisabled: boolean;
};

export const validateTodoForm = (
  title: string,
  content: string
): TodoValidationResult => {
  const trimmedTitle = title.trim();

  // タイトルは最大30文字でmaxLength制限
  const titleError =
    title.length > MAX_TODO_TITLE_LENGTH ? `タイトルは${MAX_TODO_TITLE_LENGTH}文字以内で入力してください` : "";

  // 内容は最大100文字にmaxLength制限
  const contentError =
    content.length > MAX_TODO_CONTENT_LENGTH ? `内容は${MAX_TODO_CONTENT_LENGTH}文字以内で入力してください` : "";

  // タイトルが空やスペースのみ、もしくは上限超過の場合は送信ボタンを無効化
  const isSubmitDisabled =
    trimmedTitle === "" ||
    title.length > MAX_TODO_TITLE_LENGTH ||
    content.length > MAX_TODO_CONTENT_LENGTH;

  return {
    trimmedTitle,
    titleError,
    contentError,
    isSubmitDisabled,
  };
};