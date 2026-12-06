import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@shared": path.resolve(import.meta.dirname, "shared"), "@": path.resolve(import.meta.dirname, "./client/src") } },
  test: { include: ["shared/**/*.test.ts", "server/**/*.test.ts"], testTimeout: 30000 },
});
