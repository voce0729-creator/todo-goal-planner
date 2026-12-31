// Production server for the e2e tests: in-memory MongoDB, and an SMTP server that keeps mail readable over HTTP.
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { SMTPServer } from "smtp-server";
import { closeDb, createIndexes } from "../../src/server/db";
import { APP_URL, MAIL_PORT, PORT } from "./config";

const SMTP_PORT = MAIL_PORT + 1;
const NEXT = "node_modules/next/dist/bin/next";

const mails: string[] = [];
new SMTPServer({
  authOptional: true,
  disabledCommands: ["STARTTLS"],
  onData(stream, _session, done) {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => {
      mails.push(Buffer.concat(chunks).toString("utf8"));
      done();
    });
  },
}).listen(SMTP_PORT, "127.0.0.1");
createServer((_, response) => response.end(JSON.stringify(mails))).listen(MAIL_PORT, "127.0.0.1");

const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
process.env.MONGODB_URI = mongo.getUri("e2e");
await createIndexes();
await closeDb();

const env: NodeJS.ProcessEnv = {
  ...process.env,
  NODE_ENV: "production",
  BETTER_AUTH_SECRET: "e2e-secret-that-is-at-least-32-characters",
  BETTER_AUTH_URL: APP_URL,
  SMTP_URL: `smtp://127.0.0.1:${SMTP_PORT}`,
  EMAIL_FROM: "app@example.com",
  GITHUB_CLIENT_ID: "e2e-client",
  GITHUB_CLIENT_SECRET: "e2e-secret",
};
const build = spawnSync(process.execPath, [NEXT, "build"], { env, stdio: "inherit" });
if (build.status !== 0) process.exit(1);
const next = spawn(process.execPath, [NEXT, "start", "-p", String(PORT)], { env, stdio: "inherit" });
next.on("exit", (code) => process.exit(code ?? 1));
