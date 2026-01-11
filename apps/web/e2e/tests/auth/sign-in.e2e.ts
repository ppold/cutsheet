import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

const INVALID_CREDENTIALS_PATTERN = /invalid|failed/i
const SIGN_UP_URL_PATTERN = /\/auth\/sign-up/
const SETTINGS_URL_PATTERN = /\/settings/

test.describe("User Sign In", () => {
  test("existing user can sign in", async ({ page, createUser, goto }) => {
    const user = await createUser()

    await goto({ to: "/auth/sign-in" })

    await page.getByLabel("Email").fill(user.email)
    await page.locator("#password").fill(user.password)
    await page.getByRole("button", { name: "Sign In" }).click()

    await expect(page).toHaveURL("/chat/new")
  })

  test("shows error for invalid credentials", async ({ page, goto }) => {
    await goto({ to: "/auth/sign-in" })

    await page.getByLabel("Email").fill("nonexistent@example.com")
    await page.locator("#password").fill("wrongpassword")
    await page.getByRole("button", { name: "Sign In" }).click()

    await expect(page.getByText(INVALID_CREDENTIALS_PATTERN)).toBeVisible()
  })

  test("has link to sign up page", async ({ page, goto }) => {
    await goto({ to: "/auth/sign-in" })

    const signUpLink = page.getByRole("link", { name: "Sign up" })
    await expect(signUpLink).toBeVisible()
    await signUpLink.click()

    await expect(page).toHaveURL(SIGN_UP_URL_PATTERN)
  })

  test("redirects to original page after sign in", async ({
    page,
    createUser,
    gotoWithHydration,
  }) => {
    const user = await createUser()

    await gotoWithHydration("/auth/sign-in?redirect=/settings")

    await page.getByLabel("Email").fill(user.email)
    await page.locator("#password").fill(user.password)
    await page.getByRole("button", { name: "Sign In" }).click()

    await expect(page).toHaveURL(SETTINGS_URL_PATTERN)
  })
})
