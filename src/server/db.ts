import { type ClientSession, type Db, MongoClient, type ObjectId } from "mongodb";
import type { TodoStatus } from "@/lib/types";

type Owned = { _id: ObjectId; userId: string; createdAt: Date; updatedAt: Date };

export type YearGoalDoc = Owned & { year: number; title: string; description: string };
export type WeeklyGoalDoc = { _id: ObjectId; title: string; yearGoalId: ObjectId | null };
export type WeekPlanDoc = Owned & { weekStart: string; memo: string; goals: WeeklyGoalDoc[] };
export type TodoDoc = Owned & {
  weekStart: string;
  weeklyGoalId: ObjectId | null;
  title: string;
  status: TodoStatus;
  plannedDay: number | null;
  position: number;
};

// Kept on globalThis so that hot reloads and warm serverless instances reuse one connection pool.
const cache = globalThis as typeof globalThis & { mongoClient?: MongoClient };

export function getClient(): MongoClient {
  if (!cache.mongoClient) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI 환경 변수가 필요합니다.");
    cache.mongoClient = new MongoClient(uri, { maxPoolSize: 10, maxIdleTimeMS: 60_000 });
  }
  return cache.mongoClient;
}

/** The database named in MONGODB_URI. */
export function getDb(): Db {
  return getClient().db();
}

export async function closeDb(): Promise<void> {
  await cache.mongoClient?.close();
  cache.mongoClient = undefined;
}

export const yearGoals = () => getDb().collection<YearGoalDoc>("yearGoals");
export const weekPlans = () => getDb().collection<WeekPlanDoc>("weekPlans");
export const todos = () => getDb().collection<TodoDoc>("todos");

export function withTransaction<T>(run: (session: ClientSession) => Promise<T>): Promise<T> {
  return getClient().withSession((session) => session.withTransaction(() => run(session)));
}

/** Safe to run repeatedly. */
export async function createIndexes(): Promise<void> {
  await yearGoals().createIndex({ userId: 1, year: 1 });
  await weekPlans().createIndex({ userId: 1, weekStart: 1 }, { unique: true });
  await todos().createIndex({ userId: 1, weekStart: 1, status: 1, position: 1 });
  // Better Auth collections
  await getDb().collection("user").createIndex({ email: 1 }, { unique: true });
  await getDb().collection("session").createIndex({ token: 1 }, { unique: true });
  await getDb().collection("session").createIndex({ userId: 1 });
  await getDb().collection("account").createIndex({ userId: 1 });
  await getDb().collection("verification").createIndex({ identifier: 1 });
  await getDb().collection("rateLimit").createIndex({ key: 1 });
}
