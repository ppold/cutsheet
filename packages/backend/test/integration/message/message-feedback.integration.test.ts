import { describe, expect, it } from "vitest"
import { createAuthenticatedClient, nonExistentId } from "../../client"

const FEEDBACK_ID_PATTERN = /^mfb_/

describe("Message Feedback", () => {
  it("sets positive feedback", async () => {
    const { client } = await createAuthenticatedClient("feedback-pos")
    const chat = await client.chat.create({})

    const feedback = await client.messageFeedback.set({
      chatId: chat.id,
      messageId: "msg_test123",
      isPositive: true,
    })

    expect(feedback.id).toMatch(FEEDBACK_ID_PATTERN)
    expect(feedback.messageId).toBe("msg_test123")
    expect(feedback.chatId).toBe(chat.id)
    expect(feedback.isPositive).toBe(true)
  })

  it("sets negative feedback", async () => {
    const { client } = await createAuthenticatedClient("feedback-neg")
    const chat = await client.chat.create({})

    const feedback = await client.messageFeedback.set({
      chatId: chat.id,
      messageId: "msg_test456",
      isPositive: false,
    })

    expect(feedback.isPositive).toBe(false)
  })

  it("updates feedback when setting again", async () => {
    const { client } = await createAuthenticatedClient("feedback-update")
    const chat = await client.chat.create({})

    const first = await client.messageFeedback.set({
      chatId: chat.id,
      messageId: "msg_update",
      isPositive: true,
    })
    expect(first.isPositive).toBe(true)

    const second = await client.messageFeedback.set({
      chatId: chat.id,
      messageId: "msg_update",
      isPositive: false,
    })
    expect(second.isPositive).toBe(false)
    expect(second.id).toBe(first.id)
  })

  it("removes feedback", async () => {
    const { client } = await createAuthenticatedClient("feedback-remove")
    const chat = await client.chat.create({})

    await client.messageFeedback.set({
      chatId: chat.id,
      messageId: "msg_remove",
      isPositive: true,
    })

    await client.messageFeedback.remove({
      chatId: chat.id,
      messageId: "msg_remove",
    })

    const feedbackMap = await client.messageFeedback.getByChat({
      chatId: chat.id,
    })
    expect(feedbackMap).toEqual({})
  })

  it("gets feedback map for chat", async () => {
    const { client } = await createAuthenticatedClient("feedback-get")
    const chat = await client.chat.create({})

    await client.messageFeedback.set({
      chatId: chat.id,
      messageId: "msg_a",
      isPositive: true,
    })
    await client.messageFeedback.set({
      chatId: chat.id,
      messageId: "msg_b",
      isPositive: false,
    })

    const feedbackMap = await client.messageFeedback.getByChat({
      chatId: chat.id,
    })

    expect(feedbackMap).toEqual({
      msg_a: true,
      msg_b: false,
    })
  })

  it("returns empty map for chat with no feedback", async () => {
    const { client } = await createAuthenticatedClient("feedback-empty")
    const chat = await client.chat.create({})

    const feedbackMap = await client.messageFeedback.getByChat({
      chatId: chat.id,
    })

    expect(feedbackMap).toEqual({})
  })

  it("returns NOT_FOUND for non-existent chat", async () => {
    const { client } = await createAuthenticatedClient("feedback-notfound")

    await expect(
      client.messageFeedback.set({
        chatId: nonExistentId("chat"),
        messageId: "msg_test",
        isPositive: true,
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
  })

  it("prevents access to another user's chat feedback", async () => {
    const user1 = await createAuthenticatedClient("feedback-iso1")
    const user2 = await createAuthenticatedClient("feedback-iso2")

    const chat = await user1.client.chat.create({})

    await expect(
      user2.client.messageFeedback.set({
        chatId: chat.id,
        messageId: "msg_test",
        isPositive: true,
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" })

    await expect(
      user2.client.messageFeedback.getByChat({ chatId: chat.id })
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
  })

  it("isolates feedback between users on same message", async () => {
    const user1 = await createAuthenticatedClient("feedback-multi1")
    const user2 = await createAuthenticatedClient("feedback-multi2")

    const chat1 = await user1.client.chat.create({})
    const chat2 = await user2.client.chat.create({})

    await user1.client.messageFeedback.set({
      chatId: chat1.id,
      messageId: "msg_shared",
      isPositive: true,
    })

    await user2.client.messageFeedback.set({
      chatId: chat2.id,
      messageId: "msg_shared",
      isPositive: false,
    })

    const map1 = await user1.client.messageFeedback.getByChat({
      chatId: chat1.id,
    })
    const map2 = await user2.client.messageFeedback.getByChat({
      chatId: chat2.id,
    })

    expect(map1.msg_shared).toBe(true)
    expect(map2.msg_shared).toBe(false)
  })
})
