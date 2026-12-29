import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateUserDialog } from "./CreateUserDialog";

const mockCreateUser = vi.fn();
let mockLoading = false;

vi.mock("@/hooks/useCreateUser", () => ({
  useCreateUser: () => ({
    createUser: mockCreateUser,
    loading: mockLoading,
  }),
}));

const renderDialog = (
  props: { isOpen?: boolean; onClose?: () => void } = {}
) => {
  const onClose = props.onClose ?? vi.fn();
  const isOpen = props.isOpen ?? true;
  const view = render(
    <ChakraProvider value={defaultSystem}>
      <CreateUserDialog isOpen={isOpen} onClose={onClose} />
    </ChakraProvider>
  );

  return { ...view, onClose };
};

describe("CreateUserDialog", () => {
  beforeEach(() => {
    mockCreateUser.mockReset();
    mockLoading = false;
  });

  it("isOpenがfalseのときは描画されない", () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByText("新規ユーザー登録")).not.toBeInTheDocument();
  });

  it("ラベル・プレースホルダー・maxLengthが正しく、初期状態で登録ボタンが非活性", () => {
    renderDialog();

    const nameInput = screen.getByLabelText(/ユーザー名 \(15文字以内\)/);
    const passwordInput = screen.getByLabelText(/パスワード \(8〜20文字以内\)/);

    expect(screen.getByText("新規ユーザー登録")).toBeInTheDocument();
    expect(nameInput).toHaveAttribute("placeholder", "ユーザー名を入力");
    expect(nameInput).toHaveAttribute("maxLength", "15");
    expect(passwordInput).toHaveAttribute("placeholder", "パスワードを入力");
    expect(passwordInput).toHaveAttribute("maxLength", "20");
    expect(screen.getByRole("button", { name: "登録" })).toBeDisabled();
  });

  it("ユーザー名に不正文字を入力するとエラーが出て登録ボタンが非活性のまま", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.type(screen.getByLabelText(/ユーザー名/), "user_01!");

    expect(
      screen.getByText("ユーザー名は半角英数字のみで入力してください")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "登録" })).toBeDisabled();
  });

  it("パスワードが8文字未満だとエラーが出て登録ボタンが非活性のまま", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.type(screen.getByLabelText(/パスワード/), "pass123");

    expect(
      screen.getByText("パスワードは8文字以上で入力してください")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "登録" })).toBeDisabled();
  });

  it("条件を満たすと登録ボタンが活性になり、成功時にcreateUserとonCloseが呼ばれる", async () => {
    const user = userEvent.setup();
    mockCreateUser.mockResolvedValue(true);
    const { onClose } = renderDialog();

    await user.type(screen.getByLabelText(/ユーザー名/), "newuser01");
    await user.type(screen.getByLabelText(/パスワード/), "password123");

    const submitButton = screen.getByRole("button", { name: "登録" });
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);

    await waitFor(() => {
      expect(mockCreateUser).toHaveBeenCalledWith("newuser01", "password123");
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("登録がfalseを返した場合はダイアログを閉じない", async () => {
    const user = userEvent.setup();
    mockCreateUser.mockResolvedValue(false);
    const { onClose } = renderDialog();

    await user.type(screen.getByLabelText(/ユーザー名/), "newuser01");
    await user.type(screen.getByLabelText(/パスワード/), "password123");
    await user.click(screen.getByRole("button", { name: "登録" }));

    await waitFor(() => {
      expect(mockCreateUser).toHaveBeenCalledTimes(1);
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("閉じて再オープンすると入力値がリセットされる", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(
      <ChakraProvider value={defaultSystem}>
        <CreateUserDialog isOpen={true} onClose={onClose} />
      </ChakraProvider>
    );

    const nameInput = screen.getByLabelText(/ユーザー名/);
    await user.type(nameInput, "tempuser");
    expect(nameInput).toHaveValue("tempuser");

    rerender(
      <ChakraProvider value={defaultSystem}>
        <CreateUserDialog isOpen={false} onClose={onClose} />
      </ChakraProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("dialog", { hidden: true })).toHaveAttribute(
        "data-state",
        "closed"
      );
    });

    rerender(
      <ChakraProvider value={defaultSystem}>
        <CreateUserDialog isOpen={true} onClose={onClose} />
      </ChakraProvider>
    );

    expect(screen.getByLabelText(/ユーザー名/)).toHaveValue("");
    expect(screen.getByLabelText(/パスワード/)).toHaveValue("");
    expect(screen.getByRole("button", { name: "登録" })).toBeDisabled();
  });

  it("loading中はキャンセル・登録ボタンが無効化される", () => {
    mockLoading = true;
    renderDialog();

    expect(screen.getByRole("button", { name: "キャンセル" })).toBeDisabled();

    const submitButton = screen.getAllByRole("button").find((btn) => btn.hasAttribute("data-loading"));

    expect(submitButton).toBeDefined();
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveAttribute("data-loading");
  });
});