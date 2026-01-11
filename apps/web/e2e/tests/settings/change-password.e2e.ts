import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

const CHAT_NEW_URL_PATTERN = /\/chat\/new/

test("can change password and sign in with new password", async ({
  page,
  authenticate,
  goto,
  context,
}) => {
  const user = await authenticate()
  const newPassword = "NewSecurePassword123!"

  await goto({ to: "/settings" })
  await page.getByRole("tab", { name: "Security" }).click()

  await page.locator("#currentPassword").fill(user.password)
  await page.locator("#newPassword").fill(newPassword)
  await page.locator("#confirmPassword").fill(newPassword)
  await page.getByRole("button", { name: "Change password" }).click()

  await expect(page.getByText("Password changed successfully")).toBeVisible()

  await context.clearCookies()

  await goto({ to: "/auth/sign-in" })
  await page.getByLabel("Email").fill(user.email)
  await page.locator("#password").fill(newPassword)
  await page.getByRole("button", { name: "Sign In" }).click()

  await expect(page).toHaveURL(CHAT_NEW_URL_PATTERN)
  await expect(
    page.getByText("What would you like to talk about")
  ).toBeVisible()
})
