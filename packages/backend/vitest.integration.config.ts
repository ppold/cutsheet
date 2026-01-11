import { defineWorkersConfig } from "@cloudflare/vitest-pool-workers/config"
import { isCI, sharedMiniflare, sharedSsr } from "./vitest.shared"

export default defineWorkersConfig({
  test: {
    name: "integration",
    include: ["test/integration/**/*.test.ts"],
    exclude: ["test/integration/realtime/**/*.test.ts"],
    testTimeout: isCI ? 60_000 : 10_000,
    hookTimeout: isCI ? 30_000 : 10_000,
    fileParallelism: false,
    retry: isCI ? 1 : 0,
    poolOptions: {
      workers: {
        singleWorker: true,
        isolatedStorage: true,
        main: "./dist/test/worker.js",
        miniflare: sharedMiniflare,
      },
    },
  },
  ssr: sharedSsr,
})
