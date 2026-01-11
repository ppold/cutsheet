import { describe, expect, it } from "vitest"
import { createTestClient } from "../../client"

describe("Health endpoint", () => {
  it("returns 200 OK with db status", async () => {
    const client = createTestClient()

    const data = await client.health.check()

    expect(data.status).toBe("ok")
    expect(data.timestamp).toBeTypeOf("number")
    expect(data.db).toBe("ok")
  })
})

describe("Authentication", () => {
  it("returns UNAUTHORIZED for unauthenticated requests to protected endpoints", async () => {
    const client = createTestClient()

    await expect(client.chat.list()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    })
  })
})
