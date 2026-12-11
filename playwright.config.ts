import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  timeout: 120000,
  use: { baseURL: "http://localhost:4391" },
  webServer: {
    command: "npm run preview -- --port 4391",
    url: "http://localhost:4391",
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
