import { loadPage } from "./load-page";
import type {
  CreateTodo,
  CreateWeeklyGoal,
  CreateYearGoal,
  UpdateTodo,
  UpdateWeeklyGoal,
  UpdateYearGoal,
} from "./schemas";
import type { Week, YearGoalWithLinks } from "./types";

async function send<T = void>(method: string, path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body && { "content-type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  if (response.status === 401) loadPage("/login");
  if (!response.ok) {
    const failure = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(failure?.error?.message ?? "요청을 처리하지 못했습니다.");
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

export const api = {
  getWeek: (weekStart: string) => send<Week>("GET", `/weeks/${weekStart}`),
  saveMemo: (weekStart: string, memo: string) => send("PATCH", `/weeks/${weekStart}`, { memo }),
  addWeeklyGoal: (weekStart: string, input: CreateWeeklyGoal) => send("POST", `/weeks/${weekStart}/goals`, input),
  updateWeeklyGoal: (weekStart: string, id: string, input: UpdateWeeklyGoal) =>
    send("PATCH", `/weeks/${weekStart}/goals/${id}`, input),
  deleteWeeklyGoal: (weekStart: string, id: string) => send("DELETE", `/weeks/${weekStart}/goals/${id}`),
  createTodo: (input: CreateTodo) => send("POST", "/todos", input),
  updateTodo: (id: string, input: UpdateTodo) => send("PATCH", `/todos/${id}`, input),
  deleteTodo: (id: string) => send("DELETE", `/todos/${id}`),
  listYearGoals: () => send<YearGoalWithLinks[]>("GET", "/year-goals"),
  createYearGoal: (input: CreateYearGoal) => send("POST", "/year-goals", input),
  updateYearGoal: (id: string, input: UpdateYearGoal) => send("PATCH", `/year-goals/${id}`, input),
  deleteYearGoal: (id: string) => send("DELETE", `/year-goals/${id}`),
};
