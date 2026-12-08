import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const url = process.env.TEST_DATABASE_URL ?? "postgresql://lumina:lumina@localhost:5441/lumina_test";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/setup.ts",
    fileParallelism: false,
    env: { DATABASE_URL: url, APP_TIME_ZONE: "America/Bogota" },
  },
});
