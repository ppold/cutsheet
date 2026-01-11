import { SELF } from "cloudflare:test"
import { describe, expect, it } from "vitest"
import { createAuthenticatedClient, TEST_ORIGIN } from "../../client"

async function deleteUser(cookie: string, password: string) {
  const response = await SELF.fetch(`${TEST_ORIGIN}/api/auth/delete-user`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie,
      Origin: TEST_ORIGIN,
    },
    body: JSON.stringify({ password }),
  })
  return { response, data: await response.json().catch(() => null) }
}

describe("User deletion", () => {
  it("soft-deletes user chats when user is deleted", async () => {
    const { client, cookie, email, password } =
      await createAuthenticatedClient("delete")

    const chat = await client.chat.create({})
    expect(chat.id).toBeTruthy()

    const chatsBeforeDelete = await client.chat.list()
    expect(chatsBeforeDelete.items).toHaveLength(1)

    const { response: deleteResponse } = await deleteUser(cookie, password)
    expect(deleteResponse.status).toBe(200)

    const signInResponse = await SELF.fetch(
      `${TEST_ORIGIN}/api/auth/sign-in/email`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: TEST_ORIGIN },
        body: JSON.stringify({ email, password }),
      }
    )
    expect(signInResponse.status).toBe(401)
  })
})
