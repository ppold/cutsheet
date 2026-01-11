import AxeBuilder from "@axe-core/playwright"
import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

test.describe("Accessibility", () => {
  test("sign-in page has no a11y violations", async ({ page, goto }) => {
    await goto({ to: "/auth/sign-in" })

    const results = await new AxeBuilder({ page }).analyze()

    expect(results.violations).toEqual([])
  })

  test("sign-up page has no a11y violations", async ({ page, goto }) => {
    await goto({ to: "/auth/sign-up" })

    const results = await new AxeBuilder({ page }).analyze()

    expect(results.violations).toEqual([])
  })

  test("new chat page has no a11y violations", async ({
    page,
    authenticate,
    goto,
  }) => {
    await authenticate()
    await goto({ to: "/chat/new" })

    const results = await new AxeBuilder({ page }).analyze()

    expect(results.violations).toEqual([])
  })

  test("chat page has no a11y violations", async ({ page, startNewChat }) => {
    await startNewChat()

    const results = await new AxeBuilder({ page }).analyze()

    expect(results.violations).toEqual([])
  })
})
