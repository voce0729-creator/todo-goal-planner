import { expect, it } from "vitest";
import { moveTodo } from "@/lib/board";
import type { Todo, TodoStatus } from "@/lib/types";

const todo = (id: string, status: TodoStatus): Todo => ({
  id,
  title: id,
  status,
  plannedDay: null,
  weeklyGoalId: null,
});
const todos = [todo("a", "todo"), todo("b", "todo"), todo("c", "todo"), todo("d", "done")];
const ids = (list: Todo[], status: TodoStatus) =>
  list.filter((item) => item.status === status).map((item) => item.id);

it("같은 칸에서 순서를 바꾼다", () => {
  expect(ids(moveTodo(todos, "a", "todo", 2), "todo")).toEqual(["b", "c", "a"]);
  expect(ids(moveTodo(todos, "c", "todo", 0), "todo")).toEqual(["c", "a", "b"]);
});

it("다른 칸의 지정한 위치로 옮긴다", () => {
  const moved = moveTodo(todos, "b", "done", 0);
  expect(ids(moved, "todo")).toEqual(["a", "c"]);
  expect(ids(moved, "done")).toEqual(["b", "d"]);
});
