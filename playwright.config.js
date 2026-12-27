import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  reporter: "list",
  use: {
    baseURL: process.env.BASE_URL || "http://127.0.0.1:4173",
    viewport: { width: 375, height: 812 },
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    },
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "npm start",
        port: 4173,
        reuseExistingServer: !process.env.CI,
        stdout: "ignore",
        stderr: "ignore",
      },
});
