import { randomUUID } from "node:crypto";
import { afterAll } from "vitest";
import { closeDb } from "@/server/db";

// Each test file gets its own database.
const uri = new URL(process.env.TEST_MONGODB_BASE_URI!);
uri.pathname = `/test-${randomUUID()}`;
process.env.MONGODB_URI = uri.toString();
process.env.BETTER_AUTH_SECRET = "test-secret-that-is-at-least-32-characters";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.GITHUB_CLIENT_ID = "test-client";
process.env.GITHUB_CLIENT_SECRET = "test-secret";

afterAll(closeDb);
