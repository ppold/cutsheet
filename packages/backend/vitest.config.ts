import { defineWorkersConfig } from "@cloudflare/vitest-pool-workers/config"
import { isCI, sharedMiniflare, sharedSsr } from "./vitest.shared"

export default defineWorkersConfig({
  test: {
    name: "unit",
    include: ["src/**/*.test.ts"],
    exclude: ["src/features/realtime/**/*.test.ts"],
    testTimeout: isCI ? 60_000 : 10_000,
    hookTimeout: isCI ? 30_000 : 10_000,
    poolOptions: {
      workers: {
        singleWorker: true,
        isolatedStorage: true,
        main: "./dist/unit/worker.js",
        miniflare: sharedMiniflare,
      },
    },
  },
  ssr: sharedSsr,
})
