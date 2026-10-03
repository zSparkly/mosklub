import { defineConfig } from "vitest/config";
import path from "node:path";

try {
  process.loadEnvFile(".env.test");
} catch {}

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: { include: ["src/**/*.test.ts"], globalSetup: ["src/test/global-setup.ts"], fileParallelism: false, testTimeout: 15_000 },
});
