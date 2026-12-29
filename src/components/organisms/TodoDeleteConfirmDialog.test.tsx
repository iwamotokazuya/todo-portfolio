import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TodoDeleteConfirmDialog } from "./TodoDeleteConfirmDialog";

type DeleteTarget = {
  id: number;
  type: "soft" | "hard";
};

const renderDialog = (
  props: {
    deleteTarget?: DeleteTarget | null;
    onClose?: () => void;
    onConfirm?: (target: DeleteTarget) => void;
  } = {}
) => {
  const onClose = props.onClose ?? vi.fn();
  const onConfirm = props.onConfirm ?? vi.fn();

  const view = render(
    <ChakraProvider value={defaultSystem}>
      <TodoDeleteConfirmDialog
        deleteTarget={props.deleteTarget !== undefined ? props.deleteTarget : null}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </ChakraProvider>
  );

  return { ...view, onClose, onConfirm };
};

describe("TodoDeleteConfirmDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deleteTargetがnullのときは描画されない", () => {
    renderDialog({ deleteTarget: null });

    expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByText("削除の確認")).not.toBeInTheDocument();
  });

  it("論理削除（soft）では確認メッセージと削除ボタンが表示され、確定でonConfirmが呼ばれる", async () => {
    const user = userEvent.setup();
    const target: DeleteTarget = { id: 1, type: "soft" };
    const { onConfirm, onClose } = renderDialog({ deleteTarget: target });

    expect(screen.getByText("削除の確認")).toBeInTheDocument();
    expect(
      screen.getByText("本当にこのタスクを削除しますか？")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "削除" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith(target);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("完全消去（hard）では警告メッセージと完全消去ボタンが表示され、確定でonConfirmが呼ばれる", async () => {
    const user = userEvent.setup();
    const target: DeleteTarget = { id: 9, type: "hard" };
    const { onConfirm } = renderDialog({ deleteTarget: target });

    expect(screen.getByText("完全消去の確認")).toBeInTheDocument();
    expect(
      screen.getByText("削除すると戻せませんがよいですか？")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "完全消去" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith(target);
  });

  it("「戻る」を押すとonConfirmは呼ばれずonCloseが呼ばれる", async () => {
    const user = userEvent.setup();
    const target: DeleteTarget = { id: 3, type: "soft" };
    const { onConfirm, onClose } = renderDialog({ deleteTarget: target });

    await user.click(screen.getByRole("button", { name: "戻る" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});