import { describe, expect, it } from "vitest"
import { generateTypeId, typeIdSchema } from "./typeid"

describe("typeIdSchema", () => {
  const chatSchema = typeIdSchema("chat")

  it("accepts valid TypeID with correct prefix", () => {
    expect(chatSchema.safeParse(generateTypeId("chat")).success).toBe(true)
  })

  it("rejects TypeID with wrong prefix", () => {
    const result = chatSchema.safeParse(generateTypeId("msg"))
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toContain(
      "Expected 'chat_' prefix"
    )
  })

  it("rejects malformed TypeID format", () => {
    const result = chatSchema.safeParse("not-a-typeid")
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toContain("Invalid TypeID format")
  })
})
