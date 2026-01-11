import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

const CHAT_URL_PATTERN = /\/chat\/[^/]+$/
const NON_EMPTY_TEXT_PATTERN = /.+/

test.describe("Chat Persistence", () => {
  test("messages persist after page reload", async ({ page, startNewChat }) => {
    await startNewChat()

    const input = page.locator("[data-chat-input]")
    const testMessage = "This message should persist after reload"

    await input.fill(testMessage)
    await page.getByRole("button", { name: "Send message" }).click()

    await expect(page.getByText(testMessage, { exact: true })).toBeVisible()

    const chatUrl = page.url()
    expect(chatUrl).toMatch(CHAT_URL_PATTERN)

    await page.reload()

    await expect(page.getByText(testMessage, { exact: true })).toBeVisible()
  })

  test("chat appears in sidebar after creation", async ({
    page,
    startNewChat,
    isMobile,
  }) => {
    await startNewChat()

    const input = page.locator("[data-chat-input]")
    const testMessage = "Test message for sidebar"

    await input.fill(testMessage)
    await page.getByRole("button", { name: "Send message" }).click()

    await expect(page.getByText(testMessage, { exact: true })).toBeVisible()

    if (isMobile) {
      await page.getByRole("button", { name: "Toggle Sidebar" }).click()
      await expect(page.locator('[data-slot="sidebar"]')).toBeVisible()
    }

    const sidebar = page.locator('[data-slot="sidebar"]')
    await expect(
      sidebar
        .getByRole("link")
        .filter({ hasText: NON_EMPTY_TEXT_PATTERN })
        .first()
    ).toBeVisible()
  })

  test("can navigate away and return to chat", async ({
    page,
    startNewChat,
    goto,
  }) => {
    await startNewChat()

    const input = page.locator("[data-chat-input]")
    const testMessage = "Message before navigation"

    await input.fill(testMessage)
    await page.getByRole("button", { name: "Send message" }).click()

    await expect(page.getByText(testMessage, { exact: true })).toBeVisible()

    const chatUrl = page.url()

    await goto({ to: "/settings" })
    await expect(page.getByRole("tab", { name: "Profile" })).toBeVisible()

    await page.goto(chatUrl)

    await expect(page.getByText(testMessage, { exact: true })).toBeVisible()
  })
})
