import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  timeout: 15_000,
  outputDir: "node_modules/.cache/playwright",
  reporter: "list",
  use: { actionTimeout: 4_000, trace: "retain-on-failure" },
});
