import { defineConfig, devices } from "@playwright/test";
import { APP_URL } from "./tests/e2e/config";

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  use: { ...devices["Desktop Chrome"], baseURL: APP_URL, trace: "retain-on-failure" },
  webServer: {
    command: "npx tsx tests/e2e/server.ts",
    url: `${APP_URL}/login`,
    timeout: 180_000,
  },
});
