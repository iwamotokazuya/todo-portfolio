import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatDateToSlash, isOverdue, useTodos } from "./useTodos";
import { getDocs } from "firebase/firestore";

const mockAddTodo = vi.fn();
const mockUpdateTodo = vi.fn();
const mockCompleteTodo = vi.fn();
const mockRestoreTodo = vi.fn();
const mockSoftDeleteTodo = vi.fn();
const mockRestoreFromTrash = vi.fn();
const mockHardDeleteTodo = vi.fn();

let mockUserId: string | undefined = "user-1";

type MockDoc = {
  id: string;
  data: () => Record<string, unknown>;
};

let mockDocs: MockDoc[] = [];

vi.mock("@/firebase", () => ({
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn(() => "todos-collection"),
  query: vi.fn(() => "todos-query"),
  where: vi.fn(),
  getDocs: vi.fn(),
  Timestamp: class MockTimestamp {
    private date: Date;
    constructor(date: Date) {
      this.date = date;
    }
    toDate() {
      return this.date;
    }
  },
}));

vi.mock("./useLoginUser", () => ({
  useLoginUser: () => ({
    loginUser: mockUserId ? { userId: mockUserId, isAdmin: true } : null,
  }),
}));

vi.mock("./useTodoActions", () => ({
  useTodoActions: () => ({
    addTodo: mockAddTodo,
    updateTodo: mockUpdateTodo,
    completeTodo: mockCompleteTodo,
    restoreTodo: mockRestoreTodo,
  }),
}));

vi.mock("./useTodoDeletion", () => ({
  useTodoDeletion: () => ({
    softDeleteTodo: mockSoftDeleteTodo,
    restoreFromTrash: mockRestoreFromTrash,
    hardDeleteTodo: mockHardDeleteTodo,
  }),
}));

describe("useTodos helpers", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-28T12:00:00"));
    vi.clearAllMocks();
    mockUserId = "user-1";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("isOverdueが本日基準で正しく判定される", () => {
    expect(isOverdue("2026-12-27")).toBe(true);
    expect(isOverdue("2026-12-28")).toBe(false);
    expect(isOverdue("2026-12-29")).toBe(false);
    expect(isOverdue("")).toBe(false);
  });

  it("formatDateToSlashがYYYY/MM/DDに変換し、空文字は—を返す", () => {
    expect(formatDateToSlash("2026-12-31")).toBe("2026/12/31");
    expect(formatDateToSlash("")).toBe("—");
  });
});

describe("useTodos", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-28T12:00:00"));
    vi.clearAllMocks();
    mockUserId = "user-1";

    mockDocs = [
      {
        id: "doc-1",
        data: () => ({
          todo_id: 1,
          title: "通常タスク（低）",
          content: "",
          dueDate: "2026-12-30",
          priority: 3, // low
          isCompleted: false,
          isDeleted: false,
        }),
      },
      {
        id: "doc-2",
        data: () => ({
          todo_id: 2,
          title: "期限切れタスク",
          content: "",
          dueDate: "2026-12-25",
          priority: 3, // 元はlowでも未完了＋期限切れでhigh扱いになる
          isCompleted: false,
          isDeleted: false,
        }),
      },
      {
        id: "doc-3",
        data: () => ({
          todo_id: 3,
          title: "完了タスク",
          content: "",
          dueDate: "2026-12-29",
          priority: 1,
          isCompleted: true,
          isDeleted: false,
        }),
      },
      {
        id: "doc-4",
        data: () => ({
          todo_id: 4,
          title: "削除済みタスク",
          content: "",
          dueDate: "2026-12-29",
          priority: 2,
          isCompleted: false,
          isDeleted: true,
        }),
      },
    ];

    vi.mocked(getDocs).mockResolvedValue({
      forEach: (cb: (doc: MockDoc) => void) => mockDocs.forEach(cb),
    } as never);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("active初期表示で期限切れが最上位になり、優先度highに昇格する", async () => {
    const { result } = renderHook(() => useTodos());

    await waitFor(() => {
      expect(result.current.displayedTodos).toHaveLength(2);
    });

    expect(result.current.displayedTodos[0].title).toBe("期限切れタスク");
    expect(result.current.displayedTodos[0].priority).toBe("high");
    expect(result.current.displayedTodos[1].title).toBe("通常タスク（低）");
  });

  it("フィルター切り替えでcompleted / deletedが表示され、ソート順がリセットされる", async () => {
    const { result } = renderHook(() => useTodos());

    await waitFor(() => {
      expect(result.current.displayedTodos).toHaveLength(2);
    });

    act(() => {
      result.current.handleSortPriority();
      result.current.handleFilterChange("completed");
    });

    expect(result.current.priorityOrder).toBeNull();
    expect(result.current.dueDateOrder).toBeNull();
    expect(result.current.displayedTodos.map((t) => t.title)).toEqual(["完了タスク"]);

    act(() => {
      result.current.handleFilterChange("deleted");
    });

    expect(result.current.displayedTodos.map((t) => t.title)).toEqual(["削除済みタスク"]);
  });

  it("優先度ソートと期限ソートが排他制御される", async () => {
    const { result } = renderHook(() => useTodos());

    await waitFor(() => {
      expect(result.current.displayedTodos).toHaveLength(2);
    });

    act(() => {
      result.current.handleSortPriority(); // asc
    });
    expect(result.current.priorityOrder).toBe("asc");

    act(() => {
      result.current.handleSortDueDate(); // priorityOrderがnullでないので無視される
    });
    expect(result.current.dueDateOrder).toBeNull();

    // 優先度ソートを解除（null）してから期限ソートを有効化
    act(() => {
      result.current.handleSortPriority(); // desc
    });
    expect(result.current.priorityOrder).toBe("desc");

    act(() => {
      result.current.handleSortPriority(); // null
    });
    expect(result.current.priorityOrder).toBeNull();

    act(() => {
      result.current.handleSortDueDate(); // asc
    });
    expect(result.current.dueDateOrder).toBe("asc");
  });

  it("userIdがnullのときはFirestoreを呼ばず空配列になる", async () => {
    mockUserId = undefined;
    const { result } = renderHook(() => useTodos());

    await waitFor(() => {
      expect(result.current.displayedTodos).toEqual([]);
    });
    expect(getDocs).not.toHaveBeenCalled();
  });

  it("優先度ソートの昇順・降順で実際の並び順が変わる", async () => {
    mockDocs = [
      {
        id: "doc-low",
        data: () => ({
          todo_id: 1,
          title: "低タスク",
          content: "",
          dueDate: "2026-12-30",
          priority: 3,
          isCompleted: false,
          isDeleted: false,
        }),
      },
      {
        id: "doc-medium",
        data: () => ({
          todo_id: 2,
          title: "中タスク",
          content: "",
          dueDate: "2026-12-30",
          priority: 2,
          isCompleted: false,
          isDeleted: false,
        }),
      },
      {
        id: "doc-high",
        data: () => ({
          todo_id: 3,
          title: "高タスク",
          content: "",
          dueDate: "2026-12-30",
          priority: 1,
          isCompleted: false,
          isDeleted: false,
        }),
      },
    ];

    const { result } = renderHook(() => useTodos());

    await waitFor(() => {
      expect(result.current.displayedTodos).toHaveLength(3);
    });

    act(() => {
      result.current.handleSortPriority(); // asc: high -> medium -> low
    });
    expect(result.current.displayedTodos.map((t) => t.title)).toEqual([
      "高タスク",
      "中タスク",
      "低タスク",
    ]);

    act(() => {
      result.current.handleSortPriority(); // desc: low -> medium -> high
    });
    expect(result.current.displayedTodos.map((t) => t.title)).toEqual([
      "低タスク",
      "中タスク",
      "高タスク",
    ]);
  });

  it("期限ソートの昇順・降順で実際の並び順が変わる（未設定は末尾寄り）", async () => {
    mockDocs = [
      {
        id: "doc-later",
        data: () => ({
          todo_id: 1,
          title: "期限31日",
          content: "",
          dueDate: "2026-12-31",
          priority: 2,
          isCompleted: false,
          isDeleted: false,
        }),
      },
      {
        id: "doc-none",
        data: () => ({
          todo_id: 2,
          title: "期限なし",
          content: "",
          dueDate: "",
          priority: 2,
          isCompleted: false,
          isDeleted: false,
        }),
      },
      {
        id: "doc-soon",
        data: () => ({
          todo_id: 3,
          title: "期限29日",
          content: "",
          dueDate: "2026-12-29",
          priority: 2,
          isCompleted: false,
          isDeleted: false,
        }),
      },
    ];

    const { result } = renderHook(() => useTodos());

    await waitFor(() => {
      expect(result.current.displayedTodos).toHaveLength(3);
    });

    act(() => {
      result.current.handleSortDueDate();
    });
    expect(result.current.displayedTodos.map((t) => t.title)).toEqual([
      "期限29日",
      "期限31日",
      "期限なし",
    ]);

    act(() => {
      result.current.handleSortDueDate();
    });
    expect(result.current.displayedTodos.map((t) => t.title)).toEqual([
      "期限31日",
      "期限29日",
      "期限なし",
    ]);
  });
});