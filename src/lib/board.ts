import type { Todo, TodoStatus } from "./types";

/** Mirrors the server: `index` counts the other todos in the target column. */
export function moveTodo(todos: Todo[], id: string, status: TodoStatus, index: number): Todo[] {
  const moved = todos.find((todo) => todo.id === id);
  if (!moved) return todos;
  const others = todos.filter((todo) => todo.id !== id);
  const column = others.filter((todo) => todo.status === status);
  column.splice(index, 0, { ...moved, status });
  return [...others.filter((todo) => todo.status !== status), ...column];
}
