import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

const BROWSER_NAME_PATTERN = /Chrome|Firefox|Safari|Edge|Browser/
const CREATED_DATE_PATTERN = /Created/
const SIGN_IN_URL_PATTERN = /\/auth\/sign-in/

test.describe("Sessions Management", () => {
  test("displays current session with Current badge", async ({
    page,
    authenticate,
    goto,
  }) => {
    await authenticate()

    await goto({ to: "/settings" })
    await page.getByRole("tab", { name: "Sessions" }).click()

    await expect(page.locator('[data-slot="card-title"]')).toContainText(
      "Active Sessions"
    )
    await expect(page.getByText("Current")).toBeVisible()
  })

  test("shows session details", async ({ page, authenticate, goto }) => {
    await authenticate()

    await goto({ to: "/settings" })
    await page.getByRole("tab", { name: "Sessions" }).click()

    await expect(page.getByText(BROWSER_NAME_PATTERN)).toBeVisible()
    await expect(page.getByText(CREATED_DATE_PATTERN)).toBeVisible()
  })

  test("can log out all sessions", async ({ page, authenticate, goto }) => {
    await authenticate()

    await goto({ to: "/settings" })
    await page.getByRole("tab", { name: "Sessions" }).click()

    await page.getByRole("button", { name: "Log out all sessions" }).click()

    await expect(page.getByText("Log out all sessions?")).toBeVisible()
    await page.getByRole("button", { name: "Log out all" }).click()

    await expect(page).toHaveURL(SIGN_IN_URL_PATTERN)
  })

  test("can cancel log out all sessions", async ({
    page,
    authenticate,
    goto,
  }) => {
    await authenticate()

    await goto({ to: "/settings" })
    await page.getByRole("tab", { name: "Sessions" }).click()

    await page.getByRole("button", { name: "Log out all sessions" }).click()

    await expect(page.getByText("Log out all sessions?")).toBeVisible()
    await page.getByRole("button", { name: "Cancel" }).click()

    await expect(page.locator('[data-slot="card-title"]')).toContainText(
      "Active Sessions"
    )
  })
})
