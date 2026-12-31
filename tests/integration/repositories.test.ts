import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createIndexes, weekPlans } from "@/server/db";
import { createTodo, deleteTodo, listTodos, updateTodo } from "@/server/repositories/todos";
import {
  addWeeklyGoal,
  deleteWeeklyGoal,
  getWeek,
  updateMemo,
  updateWeeklyGoal,
} from "@/server/repositories/week-plans";
import {
  createYearGoal,
  deleteYearGoal,
  listYearGoals,
  listYearGoalsWithLinks,
  updateYearGoal,
} from "@/server/repositories/year-goals";

const WEEK = "2026-12-28";
const OTHER_WEEK = "2027-01-04";
const NOT_FOUND = { code: "NOT_FOUND" };
const INVALID_LINK = { code: "INVALID_LINK" };

let a: string;
let b: string;

beforeAll(async () => {
  await createIndexes();
  await createIndexes();
});
beforeEach(() => {
  a = randomUUID();
  b = randomUUID();
});

const newYearGoal = (userId: string) => createYearGoal(userId, { year: 2026, title: "취업", description: "" });
const newWeeklyGoal = (userId: string, yearGoalId: string | null = null, weekStart = WEEK) =>
  addWeeklyGoal(userId, weekStart, { title: "이력서", yearGoalId });
const newTodo = (userId: string, title = "초안", weeklyGoalId: string | null = null) =>
  createTodo(userId, { weekStart: WEEK, title, plannedDay: null, weeklyGoalId });

describe("사용자 격리", () => {
  it("다른 사용자의 데이터를 읽거나 바꿀 수 없다", async () => {
    const yearGoal = await newYearGoal(a);
    const weeklyGoal = await newWeeklyGoal(a, yearGoal.id);
    const todo = await newTodo(a, "초안", weeklyGoal.id);
    await updateMemo(a, WEEK, "A의 메모");
    const before = await getWeek(a, WEEK);

    expect(await getWeek(b, WEEK)).toEqual({ weekStart: WEEK, memo: "", goals: [], todos: [], yearGoals: [] });
    expect(await listYearGoalsWithLinks(b)).toEqual([]);
    await expect(updateYearGoal(b, yearGoal.id, { title: "x" })).rejects.toMatchObject(NOT_FOUND);
    await expect(deleteYearGoal(b, yearGoal.id)).rejects.toMatchObject(NOT_FOUND);
    await expect(updateWeeklyGoal(b, WEEK, weeklyGoal.id, { title: "x" })).rejects.toMatchObject(NOT_FOUND);
    await expect(deleteWeeklyGoal(b, WEEK, weeklyGoal.id)).rejects.toMatchObject(NOT_FOUND);
    await expect(updateTodo(b, todo.id, { title: "x" })).rejects.toMatchObject(NOT_FOUND);
    await expect(deleteTodo(b, todo.id)).rejects.toMatchObject(NOT_FOUND);
    await updateMemo(b, WEEK, "B의 메모");

    expect(await getWeek(a, WEEK)).toEqual(before);
  });
});

describe("주간 목표 5개 제한", () => {
  it("4개일 때 동시에 2개를 추가해도 5개만 저장된다", async () => {
    for (let i = 0; i < 4; i++) await newWeeklyGoal(a);
    const results = await Promise.allSettled([newWeeklyGoal(a), newWeeklyGoal(a)]);
    expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((await getWeek(a, WEEK)).goals).toHaveLength(5);
  });

  it("주간 계획이 없을 때 동시에 추가해도 모두 저장된다", async () => {
    await Promise.all([1, 2, 3].map(() => newWeeklyGoal(a)));
    expect((await getWeek(a, WEEK)).goals).toHaveLength(3);
  });
});

describe("연결", () => {
  it("1년 목표를 삭제하면 주간 목표는 남고 연결만 해제된다", async () => {
    const deleted = await newYearGoal(a);
    const kept = await newYearGoal(a);
    await newWeeklyGoal(a, deleted.id);
    await newWeeklyGoal(a, kept.id);
    await newWeeklyGoal(a, deleted.id);
    await deleteYearGoal(a, deleted.id);
    expect(await listYearGoals(a)).toEqual([kept]);
    // Checks the stored document, because getWeek hides broken links.
    const plan = await weekPlans().findOne({ userId: a, weekStart: WEEK });
    expect(plan?.goals.map((goal) => goal.yearGoalId?.toHexString() ?? null)).toEqual([null, kept.id, null]);
  });

  it("주간 목표를 삭제하면 할 일은 남고 연결만 해제된다", async () => {
    const goal = await newWeeklyGoal(a);
    const todo = await newTodo(a, "초안", goal.id);
    await deleteWeeklyGoal(a, WEEK, goal.id);
    // listTodos returns the stored link, unlike getWeek which hides broken ones.
    expect(await listTodos(a, WEEK)).toEqual([{ ...todo, weeklyGoalId: null }]);
  });

  it("다른 주나 다른 사용자의 목표에는 연결할 수 없다", async () => {
    const otherWeekGoal = await newWeeklyGoal(a, null, OTHER_WEEK);
    const foreignWeeklyGoal = await newWeeklyGoal(b);
    const foreignYearGoal = await newYearGoal(b);
    const todo = await newTodo(a);
    const goal = await newWeeklyGoal(a);

    await expect(newTodo(a, "x", otherWeekGoal.id)).rejects.toMatchObject(INVALID_LINK);
    await expect(newTodo(a, "x", foreignWeeklyGoal.id)).rejects.toMatchObject(INVALID_LINK);
    await expect(updateTodo(a, todo.id, { weeklyGoalId: otherWeekGoal.id })).rejects.toMatchObject(INVALID_LINK);
    await expect(newWeeklyGoal(a, foreignYearGoal.id)).rejects.toMatchObject(INVALID_LINK);
    await expect(
      updateWeeklyGoal(a, WEEK, goal.id, { yearGoalId: foreignYearGoal.id }),
    ).rejects.toMatchObject(INVALID_LINK);
  });

  it("1년 목표에 연결된 주간 목표를 함께 조회한다", async () => {
    const yearGoal = await newYearGoal(a);
    const goal = await newWeeklyGoal(a, yearGoal.id);
    await newWeeklyGoal(a);
    expect(await listYearGoalsWithLinks(a)).toEqual([
      { ...yearGoal, weeklyGoals: [{ id: goal.id, title: goal.title, weekStart: WEEK }] },
    ]);
  });
});

describe("할 일 이동", () => {
  const titles = async (status: string) =>
    (await listTodos(a, WEEK)).filter((todo) => todo.status === status).map((todo) => todo.title);

  it("같은 칸과 다른 칸의 지정한 위치로 옮긴다", async () => {
    const [one, two, three] = [await newTodo(a, "1"), await newTodo(a, "2"), await newTodo(a, "3")];
    await updateTodo(a, one.id, { move: { status: "todo", index: 2 } });
    expect(await titles("todo")).toEqual(["2", "3", "1"]);

    await updateTodo(a, two.id, { move: { status: "doing", index: 0 } });
    await updateTodo(a, three.id, { move: { status: "doing", index: 0 } });
    await updateTodo(a, one.id, { move: { status: "doing", index: 1 } });
    expect(await titles("doing")).toEqual(["3", "1", "2"]);
    expect(await titles("todo")).toEqual([]);
  });

  it("동시에 같은 칸으로 옮겨도 모두 남는다", async () => {
    const items = await Promise.all(["1", "2", "3", "4"].map((title) => newTodo(a, title)));
    await Promise.all(items.map((todo) => updateTodo(a, todo.id, { move: { status: "done", index: 0 } })));
    expect((await titles("done")).sort()).toEqual(["1", "2", "3", "4"]);
  });
});

it("메모는 주별로 따로 저장된다", async () => {
  await updateMemo(a, WEEK, "이번 주");
  await updateMemo(a, OTHER_WEEK, "다음 주");
  expect((await getWeek(a, WEEK)).memo).toBe("이번 주");
  expect((await getWeek(a, OTHER_WEEK)).memo).toBe("다음 주");
});
