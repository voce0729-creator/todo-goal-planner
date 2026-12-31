import { MongoServerError, ObjectId } from "mongodb";
import type { CreateWeeklyGoal, UpdateWeeklyGoal } from "@/lib/schemas";
import { MAX_WEEKLY_GOALS, type Week, type WeeklyGoal } from "@/lib/types";
import { todos, weekPlans, withTransaction, type WeeklyGoalDoc } from "@/server/db";
import { AppError, notFound } from "@/server/errors";
import { listTodos } from "./todos";
import { listYearGoals, resolveYearGoalLink } from "./year-goals";

const toWeeklyGoal = (doc: WeeklyGoalDoc): WeeklyGoal => ({
  id: doc._id.toHexString(),
  title: doc.title,
  yearGoalId: doc.yearGoalId?.toHexString() ?? null,
});

/** Links whose target no longer exists are returned as null, so callers never see a broken link. */
export async function getWeek(userId: string, weekStart: string): Promise<Week> {
  const [plan, weekTodos, yearGoals] = await Promise.all([
    weekPlans().findOne({ userId, weekStart }),
    listTodos(userId, weekStart),
    listYearGoals(userId),
  ]);
  const yearGoalIds = new Set(yearGoals.map((goal) => goal.id));
  const goals = (plan?.goals ?? []).map(toWeeklyGoal).map((goal) => ({
    ...goal,
    yearGoalId: goal.yearGoalId && yearGoalIds.has(goal.yearGoalId) ? goal.yearGoalId : null,
  }));
  const goalIds = new Set(goals.map((goal) => goal.id));
  return {
    weekStart,
    memo: plan?.memo ?? "",
    goals,
    todos: weekTodos.map((todo) => ({
      ...todo,
      weeklyGoalId: todo.weeklyGoalId && goalIds.has(todo.weeklyGoalId) ? todo.weeklyGoalId : null,
    })),
    yearGoals,
  };
}

async function ensureWeekPlan(userId: string, weekStart: string): Promise<void> {
  const now = new Date();
  try {
    await weekPlans().updateOne(
      { userId, weekStart },
      { $setOnInsert: { memo: "", goals: [], createdAt: now, updatedAt: now } },
      { upsert: true },
    );
  } catch (error) {
    // A concurrent request created the plan first, which is what we wanted.
    if (!(error instanceof MongoServerError && error.code === 11000)) throw error;
  }
}

export async function updateMemo(userId: string, weekStart: string, memo: string): Promise<void> {
  await ensureWeekPlan(userId, weekStart);
  await weekPlans().updateOne({ userId, weekStart }, { $set: { memo, updatedAt: new Date() } });
}

export async function addWeeklyGoal(
  userId: string,
  weekStart: string,
  input: CreateWeeklyGoal,
): Promise<WeeklyGoal> {
  const goal: WeeklyGoalDoc = {
    _id: new ObjectId(),
    title: input.title,
    yearGoalId: await resolveYearGoalLink(userId, input.yearGoalId),
  };
  await ensureWeekPlan(userId, weekStart);
  // The limit is part of the filter, so concurrent requests cannot exceed it.
  const { matchedCount } = await weekPlans().updateOne(
    { userId, weekStart, [`goals.${MAX_WEEKLY_GOALS - 1}`]: { $exists: false } },
    { $push: { goals: goal }, $set: { updatedAt: new Date() } },
  );
  if (matchedCount === 0) {
    throw new AppError(409, "GOAL_LIMIT", `주간 목표는 ${MAX_WEEKLY_GOALS}개까지 만들 수 있습니다.`);
  }
  return toWeeklyGoal(goal);
}

export async function updateWeeklyGoal(
  userId: string,
  weekStart: string,
  goalId: string,
  input: UpdateWeeklyGoal,
): Promise<WeeklyGoal> {
  const _id = new ObjectId(goalId);
  const plan = await weekPlans().findOneAndUpdate(
    { userId, weekStart, "goals._id": _id },
    {
      $set: {
        updatedAt: new Date(),
        ...(input.title !== undefined && { "goals.$.title": input.title }),
        ...(input.yearGoalId !== undefined && {
          "goals.$.yearGoalId": await resolveYearGoalLink(userId, input.yearGoalId),
        }),
      },
    },
    { returnDocument: "after" },
  );
  const goal = plan?.goals.find((candidate) => candidate._id.equals(_id));
  if (!goal) throw notFound();
  return toWeeklyGoal(goal);
}

/** Todos that pointed at the deleted goal stay and become unlinked. */
export async function deleteWeeklyGoal(userId: string, weekStart: string, goalId: string): Promise<void> {
  const _id = new ObjectId(goalId);
  await withTransaction(async (session) => {
    const { matchedCount } = await weekPlans().updateOne(
      { userId, weekStart, "goals._id": _id },
      { $pull: { goals: { _id } }, $set: { updatedAt: new Date() } },
      { session },
    );
    if (matchedCount === 0) throw notFound();
    await todos().updateMany(
      { userId, weekStart, weeklyGoalId: _id },
      { $set: { weeklyGoalId: null, updatedAt: new Date() } },
      { session },
    );
  });
}
