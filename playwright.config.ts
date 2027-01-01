import { defineConfig } from "@playwright/test";
import { API_PORT } from "./e2e/fakeApi";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL,
    channel: "chrome",
    timezoneId: "America/Toronto",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `pnpm build && pnpm start -p ${PORT}`,
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    env: {
      NEXT_PUBLIC_API_URL: `http://localhost:${API_PORT}/api`,
      WEBSITE_SECRET: "test-secret",
      NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "test",
      NEXT_PUBLIC_GOOGLE_ANALYTICS: "",
    },
  },
});
