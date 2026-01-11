import AxeBuilder from "@axe-core/playwright"
import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

test.describe("Design System", () => {
  test("color tokens have no a11y violations", async ({ page, goto }) => {
    await goto({ to: "/dev/colors" })

    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })
})
