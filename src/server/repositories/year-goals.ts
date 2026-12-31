import { ObjectId } from "mongodb";
import type { CreateYearGoal, UpdateYearGoal } from "@/lib/schemas";
import type { LinkedWeeklyGoal, YearGoal, YearGoalWithLinks } from "@/lib/types";
import { weekPlans, withTransaction, yearGoals, type YearGoalDoc } from "@/server/db";
import { invalidLink, notFound } from "@/server/errors";

const toYearGoal = (doc: YearGoalDoc): YearGoal => ({
  id: doc._id.toHexString(),
  year: doc.year,
  title: doc.title,
  description: doc.description,
});

export async function listYearGoals(userId: string): Promise<YearGoal[]> {
  const docs = await yearGoals().find({ userId }).sort({ year: -1, _id: 1 }).toArray();
  return docs.map(toYearGoal);
}

export async function listYearGoalsWithLinks(userId: string): Promise<YearGoalWithLinks[]> {
  const [goals, plans] = await Promise.all([
    listYearGoals(userId),
    weekPlans()
      .find({ userId, "goals.yearGoalId": { $type: "objectId" } })
      .sort({ weekStart: -1 })
      .toArray(),
  ]);
  const links = new Map<string, LinkedWeeklyGoal[]>(goals.map((goal) => [goal.id, []]));
  for (const plan of plans) {
    for (const goal of plan.goals) {
      if (!goal.yearGoalId) continue;
      links.get(goal.yearGoalId.toHexString())?.push({
        id: goal._id.toHexString(),
        title: goal.title,
        weekStart: plan.weekStart,
      });
    }
  }
  return goals.map((goal) => ({ ...goal, weeklyGoals: links.get(goal.id) ?? [] }));
}

export async function createYearGoal(userId: string, input: CreateYearGoal): Promise<YearGoal> {
  const now = new Date();
  const doc: YearGoalDoc = { _id: new ObjectId(), userId, ...input, createdAt: now, updatedAt: now };
  await yearGoals().insertOne(doc);
  return toYearGoal(doc);
}

export async function updateYearGoal(userId: string, id: string, input: UpdateYearGoal): Promise<YearGoal> {
  const doc = await yearGoals().findOneAndUpdate(
    { _id: new ObjectId(id), userId },
    { $set: { ...input, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doc) throw notFound();
  return toYearGoal(doc);
}

/** Weekly goals that pointed at the deleted goal stay and become unlinked. */
export async function deleteYearGoal(userId: string, id: string): Promise<void> {
  const _id = new ObjectId(id);
  await withTransaction(async (session) => {
    const { deletedCount } = await yearGoals().deleteOne({ _id, userId }, { session });
    if (deletedCount === 0) throw notFound();
    await weekPlans().updateMany(
      { userId, "goals.yearGoalId": _id },
      { $set: { "goals.$[goal].yearGoalId": null, updatedAt: new Date() } },
      { session, arrayFilters: [{ "goal.yearGoalId": _id }] },
    );
  });
}

export async function resolveYearGoalLink(userId: string, id: string | null): Promise<ObjectId | null> {
  if (id === null) return null;
  const _id = new ObjectId(id);
  const goal = await yearGoals().findOne({ _id, userId }, { projection: { _id: 1 } });
  if (!goal) throw invalidLink();
  return _id;
}
