import { defineConfig, loadEnv } from "vite";
import { fileURLToPath } from "node:url";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Gerçek anahtarlarla çalışan ölçüm/duman testleri (.env.local okunur). Para harcar: bilerek çalıştırın.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/live/**/*.live.ts"],
    testTimeout: 600_000,
    env: loadEnv("", process.cwd(), ""),
  },
  resolve: {
    alias: {
      "@": r("./src"),
      "server-only": r("./tests/server-only-stub.ts"),
    },
  },
} as never);
