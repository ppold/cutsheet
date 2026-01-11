import { test } from "@cutsheet/testing/fixtures"
import { expect } from "@playwright/test"

const NEW_CHAT_URL = /\/chat\/new/

test.describe("Send Message", () => {
  test("can send a message and receive a response", async ({
    page,
    startNewChat,
  }) => {
    await startNewChat()

    const input = page.locator("[data-chat-input]")
    await input.fill("Hello, this is a test message")
    await page.getByRole("button", { name: "Send message" }).click()

    await expect(page.getByText("Hello, this is a test message")).toBeVisible()
    await expect(input).toHaveValue("")
  })

  test("send button does not submit empty messages", async ({
    page,
    startNewChat,
  }) => {
    await startNewChat()

    const input = page.locator("[data-chat-input]")
    const sendButton = page.getByRole("button", { name: "Send message" })

    await sendButton.click()
    await expect(page).toHaveURL(NEW_CHAT_URL)

    await input.fill("test")
    await expect(sendButton).toBeEnabled()
  })

  test("can send message with Enter key", async ({ page, startNewChat }) => {
    await startNewChat()

    const input = page.locator("[data-chat-input]")
    await input.fill("Message sent with Enter")
    await input.press("Enter")

    await expect(page.getByText("Message sent with Enter")).toBeVisible()
  })

  test("Shift+Enter adds newline instead of sending", async ({
    page,
    startNewChat,
  }) => {
    await startNewChat()

    const input = page.locator("[data-chat-input]")
    await input.fill("Line 1")
    await input.press("Shift+Enter")
    await input.pressSequentially("Line 2")

    const value = await input.inputValue()
    expect(value).toContain("Line 1")
    expect(value).toContain("Line 2")
  })
})
