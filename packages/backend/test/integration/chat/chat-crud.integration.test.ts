import { describe, expect, it } from "vitest"
import {
  createAuthenticatedClient,
  createTestClient,
  nonExistentId,
} from "../../client"

const CHAT_ID_PATTERN = /^chat_/

describe("Chat CRUD", () => {
  it("creates a chat", async () => {
    const { client } = await createAuthenticatedClient("create")

    const chat = await client.chat.create({})

    expect(chat.id).toBeTruthy()
    expect(chat.id).toMatch(CHAT_ID_PATTERN)
    expect(chat.title).toBeNull()
    expect(chat.isStarred).toBe(false)
  })

  it("returns empty list for new user with no chats", async () => {
    const { client } = await createAuthenticatedClient("empty")

    const result = await client.chat.list()

    expect(result.items).toHaveLength(0)
    expect(result.hasMore).toBe(false)
    expect(result.nextCursor).toBeNull()
  })

  it("lists chats with pagination", async () => {
    const { client } = await createAuthenticatedClient("list")

    await client.chat.create({})
    await client.chat.create({})
    await client.chat.create({})

    const result = await client.chat.list()

    expect(result.items).toHaveLength(3)
    expect(result.items[0]?.id).toMatch(CHAT_ID_PATTERN)
  })

  it("paginates through chats using cursor", async () => {
    const { client } = await createAuthenticatedClient("cursor")

    for (let i = 0; i < 25; i++) {
      await client.chat.create({})
    }

    const page1 = await client.chat.list({ limit: 10 })
    expect(page1.items).toHaveLength(10)
    expect(page1.hasMore).toBe(true)
    expect(page1.nextCursor).toBeTruthy()

    const page2 = await client.chat.list({ limit: 10, after: page1.nextCursor })
    expect(page2.items).toHaveLength(10)
    expect(page2.hasMore).toBe(true)

    const page1Ids = page1.items.map((c) => c.id)
    const page2Ids = page2.items.map((c) => c.id)
    const overlap = page1Ids.filter((id) => page2Ids.includes(id))
    expect(overlap).toHaveLength(0)

    const page3 = await client.chat.list({ limit: 10, after: page2.nextCursor })
    expect(page3.items).toHaveLength(5)
    expect(page3.hasMore).toBe(false)
  })

  it("gets chat metadata", async () => {
    const { client } = await createAuthenticatedClient("get")

    const chat = await client.chat.create({})
    const result = await client.chat.get({ chatId: chat.id })

    expect(result.chat.id).toBe(chat.id)
  })

  it("returns NOT_FOUND for non-existent chat", async () => {
    const { client } = await createAuthenticatedClient("notfound")

    await expect(
      client.chat.get({ chatId: nonExistentId("chat") })
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
  })

  it("updates a chat title", async () => {
    const { client } = await createAuthenticatedClient("update")

    const chat = await client.chat.create({})
    const updated = await client.chat.update({
      chatId: chat.id,
      title: "Updated Title",
    })

    expect(updated.title).toBe("Updated Title")
  })

  it("toggles chat star status", async () => {
    const { client } = await createAuthenticatedClient("star")

    const chat = await client.chat.create({})
    expect(chat.isStarred).toBe(false)

    const starred = await client.chat.toggleStar({ chatId: chat.id })
    expect(starred.isStarred).toBe(true)

    const unstarred = await client.chat.toggleStar({ chatId: chat.id })
    expect(unstarred.isStarred).toBe(false)
  })

  it("deletes a chat", async () => {
    const { client } = await createAuthenticatedClient("delete")

    const chat = await client.chat.create({})
    await client.chat.remove({ chatId: chat.id })

    await expect(client.chat.get({ chatId: chat.id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    })
  })

  it("prevents access to another user's chat", async () => {
    const user1 = await createAuthenticatedClient("isolation1")
    const user2 = await createAuthenticatedClient("isolation2")

    const chat = await user1.client.chat.create({})

    await expect(
      user2.client.chat.get({ chatId: chat.id })
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
  })

  it("returns UNAUTHORIZED for invalid session cookie", async () => {
    const client = createTestClient({
      cookie: "better-auth.session_token=invalid-session-token-abc123",
    })

    await expect(client.chat.list()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    })
  })
})
