import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Login } from "./Login";

const mockLogin = vi.fn();

vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({
    login: mockLogin,
    loading: false,
  }),
}));

const renderLogin = () =>
  render(
    <ChakraProvider value={defaultSystem}>
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    </ChakraProvider>
  );

describe("Login", () => {
  beforeEach(() => {
    mockLogin.mockReset();
  });

  it("ラベル・プレースホルダー・maxLengthが正しく、初期状態でログインボタンが非活性", () => {
    renderLogin();

    const userNameInput = screen.getByLabelText(/ユーザー名 \(15文字以内\)/);
    const passwordInput = screen.getByLabelText(/パスワード \(8〜20文字以内\)/);

    expect(userNameInput).toHaveAttribute("placeholder", "ユーザー名を入力");
    expect(userNameInput).toHaveAttribute("maxLength", "15");
    expect(passwordInput).toHaveAttribute("placeholder", "パスワードを入力");
    expect(passwordInput).toHaveAttribute("maxLength", "20");
    expect(screen.getByRole("button", { name: "ログイン" })).toBeDisabled();
  });

  it("ユーザー名に全角・記号を入力すると赤枠用エラー文言が出てボタンが非活性のまま", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/ユーザー名/), "あいう@");

    expect(
      screen.getByText("ユーザー名は半角英数字のみで入力してください")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ログイン" })).toBeDisabled();
  });

  it("パスワードが8文字未満だとエラー文言が出てボタンが非活性のまま", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/パスワード/), "1234567");

    expect(
      screen.getByText("パスワードは8文字以上で入力してください")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ログイン" })).toBeDisabled();
  });

  it("スペースのみ入力時はログインボタンが非活性のまま", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/ユーザー名/), "   ");
    await user.type(screen.getByLabelText(/パスワード/), "        ");

    expect(screen.getByRole("button", { name: "ログイン" })).toBeDisabled();
  });

  it("条件を満たすとログインボタンが活性になり、送信でloginが呼ばれる", async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValue(true);
    renderLogin();

    await user.type(screen.getByLabelText(/ユーザー名/), "user01");
    await user.type(screen.getByLabelText(/パスワード/), "password123");

    const loginButton = screen.getByRole("button", { name: "ログイン" });
    expect(loginButton).toBeEnabled();

    await user.click(loginButton);
    expect(mockLogin).toHaveBeenCalledWith("user01", "password123");
  });

  it("新規アカウント登録はこちらをクリックするとダイアログが開く", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByText("新規アカウント登録はこちら"));
    expect(screen.getByText("新規ユーザー登録")).toBeInTheDocument();
  });
});