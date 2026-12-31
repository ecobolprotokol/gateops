import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  plugins: [
    // @ts-expect-error - vite version mismatch in dependencies
    {
      name: "vitest-plugin-react",
      async config() {
        const react = await import("@vitejs/plugin-react");
        return { plugins: [react.default()] };
      },
    },
  ],
  test: {
    globals: true,
    // Integration tests share a single Postgres database and clean tables in
    // beforeEach, so running files in parallel would cause flaky cross-test
    // contention. Serialize file execution to keep the suite reliable.
    fileParallelism: false,
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
    },
    projects: [
      {
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx"],
          setupFiles: ["./tests/setup.ts"],
        },
      },
      {
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          setupFiles: ["./tests/setup-integration.ts"],
        },
      },
    ],
    exclude: ["tests/e2e/**", "node_modules/**", "dist/**", ".next/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});