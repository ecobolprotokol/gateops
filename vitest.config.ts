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
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});