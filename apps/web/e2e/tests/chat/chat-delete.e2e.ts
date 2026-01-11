import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

const CHAT_ID_URL_PATTERN = /\/chat\/(?!new)/

test.describe("Chat Delete", () => {
  test("can delete a chat from sidebar", async ({
    page,
    authenticate,
    goto,
    isMobile,
  }) => {
    await authenticate()
    await goto({ to: "/chat/new" })

    const textarea = page.locator("[data-chat-input]")
    await textarea.fill("Hello")
    await page.getByRole("button", { name: "Send message" }).click()

    await expect(page).toHaveURL(CHAT_ID_URL_PATTERN)
    await expect(page.getByText("Hello")).toBeVisible()

    if (isMobile) {
      await page.getByRole("button", { name: "Toggle Sidebar" }).click()
    }

    const chatOptionsButton = page.getByRole("button", { name: "Chat options" })
    await expect(chatOptionsButton).toBeVisible()

    await chatOptionsButton.click()
    await page.getByRole("menuitem", { name: "Delete" }).click()

    await expect(page).toHaveURL("/chat/new")
    await expect(page.getByText("Deleting chat...")).toBeVisible()
  })
})
