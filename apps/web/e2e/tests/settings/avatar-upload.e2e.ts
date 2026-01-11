import path from "node:path"
import { fileURLToPath } from "node:url"
import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const TEST_AVATAR_PATH = path.join(__dirname, "../../fixtures/test-avatar.png")
const USER_MENU_PATTERN = /user menu/i

test.describe("Avatar Upload", () => {
  test("can upload an avatar from settings", async ({
    page,
    authenticate,
    goto,
  }) => {
    await authenticate()
    await goto({ to: "/settings" })

    const uploadButton = page.getByRole("button", { name: "Upload" })
    await expect(uploadButton).toBeVisible()

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(TEST_AVATAR_PATH)

    await expect(page.getByText("Avatar updated")).toBeVisible()

    const avatarImage = page.locator('[data-slot="avatar-image"]').first()
    await expect(avatarImage).toBeVisible()
  })

  test("can remove an uploaded avatar", async ({
    page,
    authenticate,
    goto,
  }) => {
    await authenticate()
    await goto({ to: "/settings" })

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(TEST_AVATAR_PATH)
    await expect(page.getByText("Avatar updated")).toBeVisible()

    const removeButton = page.getByRole("button", { name: "Remove" })
    await expect(removeButton).toBeVisible()
    await removeButton.click()

    await expect(
      page.getByText("Avatar removed", { exact: true })
    ).toBeVisible()

    await expect(removeButton).not.toBeVisible()
  })

  test("avatar persists after page reload", async ({
    page,
    authenticate,
    goto,
  }) => {
    await authenticate()
    await goto({ to: "/settings" })

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(TEST_AVATAR_PATH)
    await expect(page.getByText("Avatar updated")).toBeVisible()

    await page.reload()

    const changeButton = page.getByRole("button", {
      name: "Change",
      exact: true,
    })
    await expect(changeButton).toBeVisible()
  })

  test("avatar appears in user menu after upload", async ({
    page,
    authenticate,
    goto,
    isMobile,
  }) => {
    await authenticate()
    await goto({ to: "/settings" })

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(TEST_AVATAR_PATH)
    await expect(page.getByText("Avatar updated")).toBeVisible()

    await goto({ to: "/chat/new" })

    if (isMobile) {
      await page.getByRole("button", { name: "Toggle Sidebar" }).click()
      await expect(page.locator('[data-slot="sidebar"]')).toBeVisible()
    }

    const userMenuButton = page.getByRole("button", { name: USER_MENU_PATTERN })
    await expect(userMenuButton).toBeVisible()
    const userMenuAvatar = userMenuButton.locator('[data-slot="avatar-image"]')
    await expect(userMenuAvatar).toBeVisible()
  })
})
