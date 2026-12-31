import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as todoRoute from "@/app/api/todos/[id]/route";
import * as todosRoute from "@/app/api/todos/route";
import * as weeklyGoalRoute from "@/app/api/weeks/[weekStart]/goals/[goalId]/route";
import * as weeklyGoalsRoute from "@/app/api/weeks/[weekStart]/goals/route";
import * as weekRoute from "@/app/api/weeks/[weekStart]/route";
import * as yearGoalRoute from "@/app/api/year-goals/[id]/route";
import * as yearGoalsRoute from "@/app/api/year-goals/route";
import { getAuth } from "@/server/auth";
import { createIndexes } from "@/server/db";

const ORIGIN = "http://localhost:3000";
const WEEK = "2026-12-28";
const MISSING_ID = "0".repeat(24);

type Handler = (request: Request, context: { params: Promise<unknown> }) => Promise<Response>;
type Options = { cookie?: string; params?: object; body?: unknown; origin?: string | null };

async function call(handler: Handler, method: string, options: Options = {}) {
  const { cookie, params = {}, body, origin = ORIGIN } = options;
  const headers = new Headers({ host: "localhost:3000" });
  if (cookie) headers.set("cookie", cookie);
  if (origin) headers.set("origin", origin);
  const request = new Request(`${ORIGIN}/api/test`, {
    method,
    headers,
    body: body === undefined || typeof body === "string" ? body : JSON.stringify(body),
  });
  const response = await handler(request, { params: Promise.resolve(params) });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}

async function signUp(): Promise<string> {
  const response = await getAuth().handler(
    new Request(`${ORIGIN}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify({ name: "테스트", email: `${randomUUID()}@example.com`, password: "password-1" }),
    }),
  );
  expect(response.status).toBe(200);
  return response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
}

const todoInput = { weekStart: WEEK, title: "초안", plannedDay: null, weeklyGoalId: null };
const yearGoalInput = { year: 2026, title: "취업", description: "" };

let a: string;
let b: string;

beforeAll(createIndexes);
beforeEach(async () => {
  a = await signUp();
  b = await signUp();
});

const writes: [string, Handler, string, object][] = [
  ["POST year-goals", yearGoalsRoute.POST, "POST", {}],
  ["PATCH year-goals/id", yearGoalRoute.PATCH, "PATCH", { id: MISSING_ID }],
  ["DELETE year-goals/id", yearGoalRoute.DELETE, "DELETE", { id: MISSING_ID }],
  ["PATCH weeks", weekRoute.PATCH, "PATCH", { weekStart: WEEK }],
  ["POST weeks/goals", weeklyGoalsRoute.POST, "POST", { weekStart: WEEK }],
  ["PATCH weeks/goals/id", weeklyGoalRoute.PATCH, "PATCH", { weekStart: WEEK, goalId: MISSING_ID }],
  ["DELETE weeks/goals/id", weeklyGoalRoute.DELETE, "DELETE", { weekStart: WEEK, goalId: MISSING_ID }],
  ["POST todos", todosRoute.POST, "POST", {}],
  ["PATCH todos/id", todoRoute.PATCH, "PATCH", { id: MISSING_ID }],
  ["DELETE todos/id", todoRoute.DELETE, "DELETE", { id: MISSING_ID }],
];
const reads: [string, Handler, string, object][] = [
  ["GET year-goals", yearGoalsRoute.GET, "GET", {}],
  ["GET weeks", weekRoute.GET, "GET", { weekStart: WEEK }],
];

describe("접근 제어", () => {
  it.each([...reads, ...writes])("%s: 비로그인은 401", async (_, handler, method, params) => {
    expect((await call(handler, method, { params })).status).toBe(401);
  });

  it.each(writes)("%s: 다른 Origin이나 Origin 없음은 403", async (_, handler, method, params) => {
    expect((await call(handler, method, { cookie: a, params, origin: "https://evil.example" })).status).toBe(403);
    expect((await call(handler, method, { cookie: a, params, origin: null })).status).toBe(403);
  });

  it("다른 사용자의 항목은 404이고 바뀌지 않는다", async () => {
    const todo = (await call(todosRoute.POST, "POST", { cookie: a, body: todoInput })).body;
    const goal = (await call(yearGoalsRoute.POST, "POST", { cookie: a, body: yearGoalInput })).body;
    const weeklyGoal = (
      await call(weeklyGoalsRoute.POST, "POST", {
        cookie: a,
        params: { weekStart: WEEK },
        body: { title: "이력서", yearGoalId: goal.id },
      })
    ).body;
    const readWeek = () => call(weekRoute.GET, "GET", { cookie: a, params: { weekStart: WEEK } });
    const before = await readWeek();

    const targets: [Handler, Handler, object][] = [
      [todoRoute.PATCH, todoRoute.DELETE, { id: todo.id }],
      [yearGoalRoute.PATCH, yearGoalRoute.DELETE, { id: goal.id }],
      [weeklyGoalRoute.PATCH, weeklyGoalRoute.DELETE, { weekStart: WEEK, goalId: weeklyGoal.id }],
    ];
    for (const [patch, remove, params] of targets) {
      expect((await call(patch, "PATCH", { cookie: b, params, body: { title: "탈취" } })).status).toBe(404);
      expect((await call(remove, "DELETE", { cookie: b, params })).status).toBe(404);
    }
    expect(await readWeek()).toEqual(before);
  });
});

describe("입력 검증", () => {
  it.each([
    ["빈 제목", { ...todoInput, title: "   " }],
    ["정의되지 않은 필드", { ...todoInput, userId: "someone" }],
    ["MongoDB 연산자", { ...todoInput, title: { $ne: null } }],
    ["월요일이 아닌 주", { ...todoInput, weekStart: "2026-12-29" }],
    ["범위를 벗어난 요일", { ...todoInput, plannedDay: 8 }],
    ["잘못된 JSON", "{"],
  ])("할 일: %s은(는) 400", async (_, body) => {
    expect((await call(todosRoute.POST, "POST", { cookie: a, body })).status).toBe(400);
  });

  it("1년 목표의 빈 제목과 정의되지 않은 필드는 400", async () => {
    for (const extra of [{ title: "" }, { userId: "someone" }]) {
      const body = { ...yearGoalInput, ...extra };
      expect((await call(yearGoalsRoute.POST, "POST", { cookie: a, body })).status).toBe(400);
    }
  });

  it("형식이 잘못된 ID와 빈 수정은 400", async () => {
    const bad = await call(todoRoute.PATCH, "PATCH", { cookie: a, params: { id: "x" }, body: { title: "y" } });
    const empty = await call(todoRoute.PATCH, "PATCH", { cookie: a, params: { id: MISSING_ID }, body: {} });
    expect([bad.status, empty.status]).toEqual([400, 400]);
  });
});

it("6번째 주간 목표는 409", async () => {
  const add = () =>
    call(weeklyGoalsRoute.POST, "POST", {
      cookie: a,
      params: { weekStart: WEEK },
      body: { title: "목표", yearGoalId: null },
    });
  for (let i = 0; i < 5; i++) expect((await add()).status).toBe(201);
  expect(await add()).toMatchObject({ status: 409, body: { error: { code: "GOAL_LIMIT" } } });
});
