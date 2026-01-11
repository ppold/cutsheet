import { test } from "@cutsheet/testing/fixtures"
import { expect } from "@playwright/test"

const WELCOME_MESSAGE = /What would you like to talk about today/i

test.describe("Chat Creation", () => {
  test("authenticated user can create a new chat", async ({
    page,
    startNewChat,
  }) => {
    await startNewChat()

    await expect(page.getByText(WELCOME_MESSAGE)).toBeVisible()
  })
})
