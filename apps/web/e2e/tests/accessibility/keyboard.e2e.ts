import AxeBuilder from "@axe-core/playwright"
import { expect } from "@playwright/test"
import { test } from "../../lib/fixtures"

const CHAT_NEW_URL = /\/chat\/new/
const SETTINGS_URL = /\/settings/

test.describe("Keyboard Navigation", () => {
  test.describe("Command Palette", () => {
    test("opens with Cmd+K / Ctrl+K", async ({ page, authenticate, goto }) => {
      await authenticate()
      await goto({ to: "/chat/new" })

      await page.locator("body").click()
      await page.keyboard.press("Meta+k")

      const dialog = page.getByRole("dialog", { name: "Command Palette" })
      await expect(dialog).toBeVisible()
    })

    test("closes with Escape", async ({ page, authenticate, goto }) => {
      await authenticate()
      await goto({ to: "/chat/new" })

      await page.locator("body").click()
      await page.keyboard.press("Meta+k")
      await expect(
        page.getByRole("dialog", { name: "Command Palette" })
      ).toBeVisible()

      await page.keyboard.press("Escape")
      await expect(
        page.getByRole("dialog", { name: "Command Palette" })
      ).not.toBeVisible()
    })
  })

  test.describe("Sequential Shortcuts", () => {
    test("g h navigates to home", async ({ page, authenticate, goto }) => {
      await authenticate()
      await goto({ to: "/settings" })

      await page.locator("body").click()
      await page.keyboard.press("g")
      await page.keyboard.press("h")

      await expect(page).toHaveURL(CHAT_NEW_URL)
    })

    test("g s navigates to settings", async ({ page, authenticate, goto }) => {
      await authenticate()
      await goto({ to: "/chat/new" })

      await page.locator("body").click()
      await page.keyboard.press("g")
      await page.keyboard.press("s")

      await expect(page).toHaveURL(SETTINGS_URL)
    })

    test("g n creates new chat", async ({ page, authenticate, goto }) => {
      await authenticate()
      await goto({ to: "/settings" })

      await page.locator("body").click()
      await page.keyboard.press("g")
      await page.keyboard.press("n")

      await expect(page).toHaveURL(CHAT_NEW_URL)
    })
  })

  test.describe("Focus Shortcuts", () => {
    test("/ focuses chat input", async ({ page, startNewChat, isMobile }) => {
      test.skip(isMobile, "Keyboard shortcuts button hidden on mobile")
      await startNewChat()

      await page.getByRole("button", { name: "Keyboard shortcuts" }).focus()
      await page.keyboard.press("/")

      const chatInput = page.locator("[data-chat-input]")
      await expect(chatInput).toBeFocused()
    })

    test("? opens keyboard shortcuts dialog", async ({
      page,
      authenticate,
      goto,
    }) => {
      await authenticate()
      await goto({ to: "/chat/new" })

      await page.locator("body").click()
      await page.keyboard.press("?")

      const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" })
      await expect(dialog).toBeVisible()
    })
  })

  test.describe("Focus Management", () => {
    test("dialog traps focus", async ({ page, authenticate, goto }) => {
      await authenticate()
      await goto({ to: "/chat/new" })

      await page.locator("body").click()
      await page.keyboard.press("?")
      const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" })
      await expect(dialog).toBeVisible()

      for (let i = 0; i < 20; i++) {
        await page.keyboard.press("Tab")
      }

      const dialogStillFocused = await page.evaluate(() => {
        const dialog = document.querySelector("[role='dialog']")
        return dialog?.contains(document.activeElement)
      })
      expect(dialogStillFocused).toBe(true)
    })
  })

  test.describe("Accessibility Compliance", () => {
    test("keyboard shortcuts dialog has no a11y violations", async ({
      page,
      authenticate,
      goto,
    }) => {
      await authenticate()
      await goto({ to: "/chat/new" })

      await page.locator("body").click()
      await page.keyboard.press("?")
      await expect(
        page.getByRole("dialog", { name: "Keyboard shortcuts" })
      ).toBeVisible()

      const results = await new AxeBuilder({ page })
        .include('[role="dialog"]')
        .disableRules(["color-contrast"])
        .analyze()

      expect(results.violations).toEqual([])
    })

    test("command palette has no a11y violations", async ({
      page,
      authenticate,
      goto,
    }) => {
      await authenticate()
      await goto({ to: "/chat/new" })

      await page.locator("body").click()
      await page.keyboard.press("Meta+k")
      await expect(
        page.getByRole("dialog", { name: "Command Palette" })
      ).toBeVisible()

      const results = await new AxeBuilder({ page })
        .include('[role="dialog"]')
        .disableRules(["color-contrast"])
        .analyze()

      expect(results.violations).toEqual([])
    })
  })
})
