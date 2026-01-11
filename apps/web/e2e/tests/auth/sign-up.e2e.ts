import { createTestUser } from "@cutsheet/testing/user"
import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

const DUPLICATE_EMAIL_ERROR_PATTERN = /already exists|sign up failed/i
const SIGN_IN_URL_PATTERN = /\/auth\/sign-in/

test.describe("User Registration", () => {
  test("new user can sign up and access home", async ({ page, goto }) => {
    const user = createTestUser()

    await goto({ to: "/auth/sign-up" })

    await page.getByLabel("Name").fill(user.name)
    await page.getByLabel("Email").fill(user.email)
    await page.locator("#password").fill(user.password)
    await page.getByRole("button", { name: "Create account" }).click()

    await expect(page).toHaveURL("/chat/new")
  })

  test("shows error for duplicate email", async ({ page, goto, context }) => {
    const user = createTestUser()

    await goto({ to: "/auth/sign-up" })
    await page.getByLabel("Name").fill(user.name)
    await page.getByLabel("Email").fill(user.email)
    await page.locator("#password").fill(user.password)
    await page.getByRole("button", { name: "Create account" }).click()
    await expect(page).toHaveURL("/chat/new")

    await context.clearCookies()
    await page.reload()
    await goto({ to: "/auth/sign-up" })
    await page.getByLabel("Name").fill(user.name)
    await page.getByLabel("Email").fill(user.email)
    await page.locator("#password").fill(user.password)
    await page.getByRole("button", { name: "Create account" }).click()

    await expect(page.getByText(DUPLICATE_EMAIL_ERROR_PATTERN)).toBeVisible()
  })

  test("has link to sign in page", async ({ page, goto }) => {
    await goto({ to: "/auth/sign-up" })

    const signInLinks = page.getByRole("link", { name: "Sign in" })
    const bottomSignInLink = signInLinks.last()
    await expect(bottomSignInLink).toBeVisible()
    await bottomSignInLink.click()

    await expect(page).toHaveURL(SIGN_IN_URL_PATTERN)
  })
})
