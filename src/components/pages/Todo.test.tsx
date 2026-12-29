import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Todo } from "./Todo";
import type { FilterStatus, Priority, TodoItem } from "@/types/todo";

const mockHandleFilterChange = vi.fn();
const mockHandleSortPriority = vi.fn();
const mockHandleSortDueDate = vi.fn();
const mockSetIsAddOpen = vi.fn();
const mockSetEditingTodo = vi.fn();
const mockAddTodo = vi.fn();
const mockUpdateTodo = vi.fn();
const mockCompleteTodo = vi.fn();
const mockRestoreTodo = vi.fn();
const mockSoftDeleteTodo = vi.fn();
const mockRestoreFromTrash = vi.fn();
const mockHardDeleteTodo = vi.fn();

let mockDisplayedTodos: TodoItem[] = [];
let mockFilterStatus: FilterStatus = "active";
let mockPriorityOrder: "asc" | "desc" | null = null;
let mockDueDateOrder: "asc" | "desc" | null = null;
let mockIsAddOpen = false;
let mockEditingTodo: TodoItem | null = null;
let mockIsAdmin = false;

vi.mock("@/hooks/useAutoLogout", () => ({
  useAutoLogout: vi.fn(),
}));

vi.mock("@/hooks/useLoginUser", () => ({
  useLoginUser: () => ({
    loginUser: { id: 1, userName: "testuser", isAdmin: mockIsAdmin },
  }),
}));

vi.mock("@/hooks/useTodos", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/useTodos")>();

  return {
    ...actual,
    useTodos: () => ({
      displayedTodos: mockDisplayedTodos,
      filterStatus: mockFilterStatus,
      handleFilterChange: mockHandleFilterChange,
      priorityOrder: mockPriorityOrder,
      dueDateOrder: mockDueDateOrder,
      handleSortPriority: mockHandleSortPriority,
      handleSortDueDate: mockHandleSortDueDate,
      isAddOpen: mockIsAddOpen,
      setIsAddOpen: mockSetIsAddOpen,
      editingTodo: mockEditingTodo,
      setEditingTodo: mockSetEditingTodo,
      addTodo: mockAddTodo,
      updateTodo: mockUpdateTodo,
      completeTodo: mockCompleteTodo,
      restoreTodo: mockRestoreTodo,
      softDeleteTodo: mockSoftDeleteTodo,
      restoreFromTrash: mockRestoreFromTrash,
      hardDeleteTodo: mockHardDeleteTodo,
    }),
  };
});

const renderTodo = () =>
  render(
    <ChakraProvider value={defaultSystem}>
      <MemoryRouter>
        <Todo />
      </MemoryRouter>
    </ChakraProvider>
  );

describe("Todo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFilterStatus = "active";
    mockPriorityOrder = null;
    mockDueDateOrder = null;
    mockIsAddOpen = false;
    mockEditingTodo = null;
    mockIsAdmin = false;

    mockSetIsAddOpen.mockImplementation((next: boolean) => {
      mockIsAddOpen = next;
    });

    mockDisplayedTodos = [
      {
        id: 1,
        title: "買い物に行く",
        content: "牛乳を買う",
        dueDate: "2026-12-31",
        priority: "medium" as Priority,
        isCompleted: false,
        isDeleted: false,
        createdAt: "2026-12-28T00:00:00.000Z",
      },
      {
        id: 2,
        title: "テストを書く",
        content: "Vitestで検証",
        dueDate: "2026-12-30",
        priority: "high" as Priority,
        isCompleted: true,
        isDeleted: false,
        createdAt: "2026-12-27T00:00:00.000Z",
      },
    ];
  });

  it("Todo一覧が表示される", () => {
    renderTodo();

    expect(screen.getByText("買い物に行く")).toBeInTheDocument();
    expect(screen.getByText("テストを書く")).toBeInTheDocument();
  });

  it("新規登録ボタンからsetIsAddOpen(true)が呼ばれる", async () => {
    const user = userEvent.setup();
    renderTodo();

    await user.click(screen.getByRole("button", { name: /新規登録/ }));

    expect(mockSetIsAddOpen).toHaveBeenCalledWith(true);
  });

  it("完了操作でcompleteTodoが呼ばれる", async () => {
    const user = userEvent.setup();
    mockCompleteTodo.mockResolvedValue(undefined);
    renderTodo();

    const completeButtons = screen.getAllByRole("button", { name: /完了/ });
    await user.click(completeButtons[0]);

    await waitFor(() => {
      expect(mockCompleteTodo).toHaveBeenCalledWith(1);
    });
  });

  it("削除ボタン押下で削除確認ダイアログが開き、確定でsoftDeleteTodoが呼ばれる", async () => {
    const user = userEvent.setup();
    renderTodo();

    const deleteButtons = screen.getAllByRole("button", { name: /削除/ });
    await user.click(deleteButtons[0]);

    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).toHaveAttribute("data-state", "open");

    const confirmButton = screen.getByRole("button", { name: /削除する|確定|削除/ });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(mockSoftDeleteTodo).toHaveBeenCalledWith(1);
    });
  });
});