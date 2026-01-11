import { test as base } from "@cutsheet/testing/fixtures"
import { type BuildUrlOptions, buildUrl, type RoutePath } from "./routes"

export const test = base.extend<{
  goto: <T extends RoutePath>(opts: BuildUrlOptions<T>) => Promise<void>
  isMobile: boolean
}>({
  goto: async ({ gotoWithHydration }, use) => {
    await use((opts) => gotoWithHydration(buildUrl(opts)))
  },
  isMobile: [
    async ({ baseURL: _baseURL }, use, testInfo) => {
      await use(testInfo.project.name === "mobile")
    },
    { scope: "test" },
  ],
})
