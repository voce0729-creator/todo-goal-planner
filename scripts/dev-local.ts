// Runs the dev server with a MongoDB that needs no installation. Data is kept in .local-db.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { closeDb, createIndexes } from "../src/server/db";

const dbPath = ".local-db";
mkdirSync(dbPath, { recursive: true });

const mongo = await MongoMemoryReplSet.create({
  replSet: { count: 1, name: "local", storageEngine: "wiredTiger" },
  instanceOpts: [{ port: 27117, dbPath }],
});
process.env.MONGODB_URI = mongo.getUri("todo-goal-planner");
process.env.BETTER_AUTH_SECRET ??= "local-development-only-secret-0123456789";
process.env.BETTER_AUTH_URL ??= "http://localhost:3000";
await createIndexes();
await closeDb();

const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev"], { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => next.kill(signal));
next.on("exit", async (code) => {
  await mongo.stop({ doCleanup: false });
  process.exit(code ?? 0);
});
