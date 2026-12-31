import type { Todo } from "./types";

export function getProgress(todos: Pick<Todo, "status">[]) {
  const total = todos.length;
  const done = todos.filter((todo) => todo.status === "done").length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}
