import { test as base, expect } from "@playwright/test"
import type { SeededUser, SeededUserWithSession } from "./seed"
import { deleteUser, SESSION_COOKIE_NAME, seedUserWithSession } from "./seed"
import type { TestUser } from "./user"
import { createTestUser } from "./user"

function withUserCleanup<T>(
  baseURL: string | undefined,
  transform: (user: SeededUserWithSession) => T
) {
  const url = baseURL ?? "http://localhost:5173"
  const users: SeededUserWithSession[] = []

  const create = async (overrides: Partial<TestUser> = {}) => {
    const user = await seedUserWithSession(createTestUser(overrides), url)
    users.push(user)
    return transform(user)
  }

  const cleanup = () =>
    Promise.allSettled(users.map((u) => deleteUser(u.signedSessionToken, url)))

  return { create, cleanup }
}

const CHAT_URL_PATTERN = /\/chat\//

interface Fixtures {
  gotoWithHydration: (
    url: string,
    options?: { timeout?: number }
  ) => Promise<void>
  createUser: (overrides?: Partial<TestUser>) => Promise<SeededUser>
  authenticate: (
    overrides?: Partial<TestUser>
  ) => Promise<SeededUserWithSession>
  startNewChat: (
    overrides?: Partial<TestUser>
  ) => Promise<SeededUserWithSession>
}

export const test = base.extend<Fixtures>({
  gotoWithHydration: async ({ page }, use) => {
    await use(async (url, options) => {
      await page.goto(url, { waitUntil: "domcontentloaded" })
      await page.waitForFunction(
        () => document.body.classList.contains("hydrated"),
        {
          timeout: options?.timeout ?? 30_000,
        }
      )
    })
  },

  createUser: async ({ baseURL }, use) => {
    const { create, cleanup } = withUserCleanup(
      baseURL,
      ({ sessionToken, signedSessionToken, ...user }) => user
    )
    await use(create)
    await cleanup()
  },

  authenticate: async ({ page, baseURL }, use) => {
    const { create, cleanup } = withUserCleanup(baseURL, (user) => user)
    await use(async (overrides) => {
      const user = await create(overrides)
      await page.context().addCookies([
        {
          name: SESSION_COOKIE_NAME,
          value: user.signedSessionToken,
          domain: "localhost",
          path: "/",
        },
      ])
      return user
    })
    await cleanup()
  },

  startNewChat: async ({ page, baseURL, gotoWithHydration }, use) => {
    const { create, cleanup } = withUserCleanup(baseURL, (user) => user)
    await use(async (overrides) => {
      const user = await create(overrides)
      await page.context().addCookies([
        {
          name: SESSION_COOKIE_NAME,
          value: user.signedSessionToken,
          domain: "localhost",
          path: "/",
        },
      ])
      await gotoWithHydration("/chat/new")
      await expect(page).toHaveURL(CHAT_URL_PATTERN)
      return user
    })
    await cleanup()
  },
})
