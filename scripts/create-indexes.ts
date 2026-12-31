import { existsSync } from "node:fs";
import { closeDb, createIndexes } from "../src/server/db";

// Same precedence as Next.js: existing variables, then .env.local, then .env.
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

await createIndexes();
await closeDb();
console.log("인덱스를 만들었습니다.");
