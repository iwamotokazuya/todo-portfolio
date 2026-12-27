export const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9]*$/;
export const MAX_USERNAME_LENGTH = 15;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 20;

export type AuthValidationResult = {
  trimmedUserName: string;
  userNameError: string;
  passwordError: string;
  isSubmitDisabled: boolean;
};

export const validateAuthForm = (
  userName: string,
  password: string
): AuthValidationResult => {
  const trimmedUserName = userName.trim();
  const isAlphanumeric = ALPHANUMERIC_REGEX.test(trimmedUserName);

  // ユーザー名は半角英数字のみ
  const userNameError = !isAlphanumeric ? "ユーザー名は半角英数字のみで入力してください" : "";

  // パスワードは入力済みで8文字未満のときのみエラー表示
  const passwordError =
    password.length > 0 && password.length < MIN_PASSWORD_LENGTH ? `パスワードは${MIN_PASSWORD_LENGTH}文字以上で入力してください` : "";

  // ユーザー名が空/スペースのみ、半角英数字以外、または15文字超なら無効
  // パスワードが8文字未満、または20文字超なら無効
  const isSubmitDisabled =
    trimmedUserName === "" ||
    !isAlphanumeric ||
    trimmedUserName.length > MAX_USERNAME_LENGTH ||
    password.length < MIN_PASSWORD_LENGTH ||
    password.length > MAX_PASSWORD_LENGTH;

  return {
    trimmedUserName,
    userNameError,
    passwordError,
    isSubmitDisabled,
  };
};