import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: false,
    include: ["src/**/*.test.ts"],
    // Smoke tests spawn the built CLI; give them headroom.
    testTimeout: 30_000,
  },
});
