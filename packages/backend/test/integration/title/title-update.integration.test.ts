import { describe, expect, it } from "vitest"
import { createAuthenticatedClient } from "../../client"

describe("Title Update", () => {
  it("updates chat title via API", async () => {
    const { client } = await createAuthenticatedClient("title-update")

    const chat = await client.chat.create({})
    expect(chat.title).toBeNull()

    const updated = await client.chat.update({
      chatId: chat.id,
      title: "Generated Title",
    })

    expect(updated.title).toBe("Generated Title")

    const fetched = await client.chat.get({ chatId: chat.id })
    expect(fetched.chat.title).toBe("Generated Title")
  })

  it("preserves other chat properties when updating title", async () => {
    const { client } = await createAuthenticatedClient("title-preserve")

    const chat = await client.chat.create({})

    await client.chat.toggleStar({ chatId: chat.id })

    await client.chat.update({
      chatId: chat.id,
      title: "New Title",
    })

    const fetched = await client.chat.get({ chatId: chat.id })
    expect(fetched.chat.title).toBe("New Title")
    expect(fetched.chat.isStarred).toBe(true)
  })

  it("allows updating title multiple times", async () => {
    const { client } = await createAuthenticatedClient("title-multi")

    const chat = await client.chat.create({})

    await client.chat.update({ chatId: chat.id, title: "First Title" })
    await client.chat.update({ chatId: chat.id, title: "Second Title" })
    const result = await client.chat.update({
      chatId: chat.id,
      title: "Final Title",
    })

    expect(result.title).toBe("Final Title")
  })

  it("shows updated title in chat list", async () => {
    const { client } = await createAuthenticatedClient("title-list")

    const chat = await client.chat.create({})
    await client.chat.update({ chatId: chat.id, title: "Listed Title" })

    const list = await client.chat.list()
    const foundChat = list.items.find((c: { id: string }) => c.id === chat.id)

    expect(foundChat).toBeDefined()
    expect(foundChat?.title).toBe("Listed Title")
  })
})
