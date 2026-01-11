import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

test.describe("Sign Out", () => {
  test("can sign out from user menu", async ({
    page,
    goto,
    authenticate,
    isMobile,
  }) => {
    test.skip(isMobile, "User menu in sidebar footer not accessible on mobile")
    await authenticate()
    await goto({ to: "/settings" })

    await page.getByRole("button", { name: "User menu" }).click()
    await page.getByRole("menuitem", { name: "Sign out" }).click()

    await expect(page).toHaveURL("/auth/sign-in")
  })
})
