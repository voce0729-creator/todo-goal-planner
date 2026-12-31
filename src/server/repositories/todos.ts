import { ObjectId } from "mongodb";
import type { CreateTodo, UpdateTodo } from "@/lib/schemas";
import type { Todo } from "@/lib/types";
import { type TodoDoc, todos, weekPlans, withTransaction } from "@/server/db";
import { invalidLink, notFound } from "@/server/errors";

const toTodo = (doc: TodoDoc): Todo => ({
  id: doc._id.toHexString(),
  title: doc.title,
  status: doc.status,
  plannedDay: doc.plannedDay,
  weeklyGoalId: doc.weeklyGoalId?.toHexString() ?? null,
});

export async function listTodos(userId: string, weekStart: string): Promise<Todo[]> {
  const docs = await todos().find({ userId, weekStart }).sort({ status: 1, position: 1, _id: 1 }).toArray();
  return docs.map(toTodo);
}

async function resolveWeeklyGoalLink(
  userId: string,
  weekStart: string,
  id: string | null,
): Promise<ObjectId | null> {
  if (id === null) return null;
  const _id = new ObjectId(id);
  const plan = await weekPlans().findOne({ userId, weekStart, "goals._id": _id }, { projection: { _id: 1 } });
  if (!plan) throw invalidLink();
  return _id;
}

export async function createTodo(userId: string, input: CreateTodo): Promise<Todo> {
  const { weekStart, title, plannedDay } = input;
  const weeklyGoalId = await resolveWeeklyGoalLink(userId, weekStart, input.weeklyGoalId);
  const last = await todos().findOne({ userId, weekStart, status: "todo" }, { sort: { position: -1 } });
  const now = new Date();
  const doc: TodoDoc = {
    _id: new ObjectId(),
    userId,
    weekStart,
    weeklyGoalId,
    title,
    status: "todo",
    plannedDay,
    position: last ? last.position + 1 : 0,
    createdAt: now,
    updatedAt: now,
  };
  await todos().insertOne(doc);
  return toTodo(doc);
}

export async function updateTodo(userId: string, id: string, input: UpdateTodo): Promise<Todo> {
  const _id = new ObjectId(id);
  const { move, weeklyGoalId, ...fields } = input;

  return withTransaction(async (session) => {
    const current = await todos().findOne({ _id, userId }, { session });
    if (!current) throw notFound();

    const next: TodoDoc = { ...current, ...fields, updatedAt: new Date() };
    if (weeklyGoalId !== undefined) {
      next.weeklyGoalId = await resolveWeeklyGoalLink(userId, current.weekStart, weeklyGoalId);
    }
    if (move) {
      const siblings = await todos()
        .find({ userId, weekStart: current.weekStart, status: move.status, _id: { $ne: _id } }, { session })
        .sort({ position: 1, _id: 1 })
        .toArray();
      next.status = move.status;
      next.position = Math.min(move.index, siblings.length);
      const shifted = siblings
        .map((sibling, i) => ({ sibling, position: i < next.position ? i : i + 1 }))
        .filter(({ sibling, position }) => sibling.position !== position);
      if (shifted.length > 0) {
        await todos().bulkWrite(
          shifted.map(({ sibling, position }) => ({
            updateOne: { filter: { _id: sibling._id, userId }, update: { $set: { position } } },
          })),
          { session },
        );
      }
    }
    await todos().replaceOne({ _id, userId }, next, { session });
    return toTodo(next);
  });
}

export async function deleteTodo(userId: string, id: string): Promise<void> {
  const { deletedCount } = await todos().deleteOne({ _id: new ObjectId(id), userId });
  if (deletedCount === 0) throw notFound();
}
