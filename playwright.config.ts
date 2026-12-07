import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  webServer: { command: "node e2e/serve.mjs", url: "http://localhost:4373", reuseExistingServer: true, timeout: 60_000 },
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:4373" },
  // WebKit is not listed: it needs system libs (gtk4, gstreamer) unavailable on the build host.
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
  ],
});
