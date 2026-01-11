import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

const SETTINGS_URL_PATTERN = /\/settings/

test.describe("Delete Account", () => {
  test("can delete account from settings", async ({
    page,
    authenticate,
    goto,
  }) => {
    await authenticate()
    await goto({ to: "/settings" })
    await page.getByRole("tab", { name: "Security" }).click()
    await page.getByRole("button", { name: "Delete account" }).click()

    await expect(page.getByText("This action cannot be undone")).toBeVisible()

    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete account" })
      .click()

    await expect(page).toHaveURL("/auth/sign-in")
  })

  test("can cancel account deletion", async ({ page, authenticate, goto }) => {
    await authenticate()
    await goto({ to: "/settings" })
    await page.getByRole("tab", { name: "Security" }).click()
    await page.getByRole("button", { name: "Delete account" }).click()

    await expect(page.getByText("This action cannot be undone")).toBeVisible()

    await page.getByRole("button", { name: "Cancel" }).click()

    await expect(page).toHaveURL(SETTINGS_URL_PATTERN)
    await expect(
      page.getByRole("button", { name: "Delete account" })
    ).toBeVisible()
  })
})
