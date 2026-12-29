import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TodoDialog } from "./TodoDialog";
import type { Priority, TodoItem } from "@/types/todo";

type SavePayload = {
  title: string;
  content: string;
  dueDate: string;
  priority: Priority;
};

const renderDialog = (
  props: {
    isOpen?: boolean;
    editingTodo?: TodoItem | null;
    isOverdue?: (date: string) => boolean;
    onClose?: () => void;
    onSave?: (todo: SavePayload, id?: number) => Promise<boolean>;
  } = {}
) => {
  const onClose = props.onClose ?? vi.fn();
  const onSave = props.onSave ?? vi.fn().mockResolvedValue(true);
  const isOverdue = props.isOverdue ?? vi.fn(() => false);

  const view = render(
    <ChakraProvider value={defaultSystem}>
      <TodoDialog
        isOpen={props.isOpen ?? true}
        editingTodo={props.editingTodo ?? null}
        isOverdue={isOverdue}
        onClose={onClose}
        onSave={onSave}
      />
    </ChakraProvider>
  );

  return { ...view, onClose, onSave, isOverdue };
};

const getInputs = () => {
  const textboxes = screen.getAllByRole("textbox");
  const titleInput = textboxes[0];
  const contentInput = textboxes[1];
  const dueDateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
  return { titleInput, contentInput, dueDateInput };
};

describe("TodoDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("新規作成モードの初期表示とmaxLengthが正しく、登録するボタンが非活性", () => {
    renderDialog();

    const { titleInput, contentInput, dueDateInput } = getInputs();

    expect(screen.getByText("新規TODO作成")).toBeInTheDocument();
    expect(titleInput).toHaveValue("");
    expect(titleInput).toHaveAttribute("maxLength", "30");
    expect(contentInput).toHaveValue("");
    expect(contentInput).toHaveAttribute("maxLength", "100");
    expect(dueDateInput).toHaveValue("");
    expect(screen.getByRole("button", { name: "中" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "登録する" })).toBeDisabled();
  });

  it("編集モードではeditingTodoの値が初期セットされ、変更を保存ボタンになる", () => {
    const editingTodo: TodoItem = {
      id: 10,
      title: "既存のタスク",
      content: "詳細メモ",
      dueDate: "2026-12-31",
      priority: "high",
      isCompleted: false,
      isDeleted: false,
      createdAt: "2026-12-20T00:00:00.000Z",
    };

    renderDialog({ editingTodo });

    const { titleInput, contentInput, dueDateInput } = getInputs();

    expect(screen.getByText("TODOの編集")).toBeInTheDocument();
    expect(titleInput).toHaveValue("既存のタスク");
    expect(contentInput).toHaveValue("詳細メモ");
    expect(dueDateInput).toHaveValue("2026-12-31");
    expect(screen.getByRole("button", { name: "高" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "変更を保存" })).toBeEnabled();
  });

  it("スペースのみのタイトルでは登録ボタンが非活性のまま", async () => {
    const user = userEvent.setup();
    const { onSave } = renderDialog();
    const { titleInput } = getInputs();

    await user.type(titleInput, "   ");

    expect(screen.getByRole("button", { name: "登録する" })).toBeDisabled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("期限がisOverdueに該当するとエラーが表示されonSaveは呼ばれない", async () => {
    const user = userEvent.setup();
    const isOverdue = vi.fn(() => true);
    const { onSave, onClose } = renderDialog({ isOverdue });
    const { titleInput, dueDateInput } = getInputs();

    await user.type(titleInput, "期限切れタスク");
    await user.type(dueDateInput, "2020-01-01");
    await user.click(screen.getByRole("button", { name: "登録する" }));

    expect(
      screen.getByText("期限は本日以降の日付を指定してください")
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("新規作成で有効な入力を送信するとtrimされたtitleとidなしでonSaveが呼ばれ、成功時に閉じる", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(true);
    const { onClose } = renderDialog({ onSave });
    const { titleInput, contentInput, dueDateInput } = getInputs();

    await user.type(titleInput, "  買い物リスト  ");
    await user.type(contentInput, "牛乳と卵");
    await user.type(dueDateInput, "2026-12-31");
    await user.click(screen.getByRole("button", { name: "登録する" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        {
          title: "買い物リスト",
          content: "牛乳と卵",
          dueDate: "2026-12-31",
          priority: "medium",
        });
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("編集モードで保存するとeditingTodo.id付きでonSaveが呼ばれる", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(true);
    const editingTodo: TodoItem = {
      id: 42,
      title: "元のタイトル",
      content: "元の詳細",
      dueDate: "2026-12-30",
      priority: "low",
      isCompleted: false,
      isDeleted: false,
      createdAt: "2026-12-20T00:00:00.000Z",
    };

    const { onClose } = renderDialog({ editingTodo, onSave });
    const { titleInput } = getInputs();

    await user.clear(titleInput);
    await user.type(titleInput, "更新後のタイトル");
    await user.click(screen.getByRole("button", { name: "変更を保存" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        {
          title: "更新後のタイトル",
          content: "元の詳細",
          dueDate: "2026-12-30",
          priority: "low",
        },
        42
      );
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("onSaveがfalseを返した場合はダイアログを閉じない", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(false);
    const { onClose } = renderDialog({ onSave });
    const { titleInput } = getInputs();

    await user.type(titleInput, "保存失敗タスク");
    await user.click(screen.getByRole("button", { name: "登録する" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("閉じて再オープンするとフォーム状態と期限エラーがリセットされる", async () => {
    const user = userEvent.setup();
    const isOverdue = vi.fn(() => true);
    const onSave = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();

    const { rerender } = render(
      <ChakraProvider value={defaultSystem}>
        <TodoDialog
          isOpen={true}
          editingTodo={null}
          isOverdue={isOverdue}
          onClose={onClose}
          onSave={onSave}
        />
      </ChakraProvider>
    );

    const { titleInput, dueDateInput } = getInputs();
    await user.type(titleInput, "一時入力");
    await user.type(dueDateInput, "2020-01-01");
    await user.click(screen.getByRole("button", { name: "登録する" }));
    expect(
      screen.getByText("期限は本日以降の日付を指定してください")
    ).toBeInTheDocument();

    rerender(
      <ChakraProvider value={defaultSystem}>
        <TodoDialog
          isOpen={false}
          editingTodo={null}
          isOverdue={isOverdue}
          onClose={onClose}
          onSave={onSave}
        />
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
        <TodoDialog
          isOpen={true}
          editingTodo={null}
          isOverdue={isOverdue}
          onClose={onClose}
          onSave={onSave}
        />
      </ChakraProvider>
    );

    const reopened = getInputs();
    expect(reopened.titleInput).toHaveValue("");
    expect(reopened.dueDateInput).toHaveValue("");
    expect(
      screen.queryByText("期限は本日以降の日付を指定してください")
    ).not.toBeInTheDocument();
  });
});