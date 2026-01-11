import { describe, expect, it, vi } from "vitest"
import { requireFound } from "./require-found"

function createMockErrors() {
  return {
    NOT_FOUND: vi.fn(({ data }) => new Error(`Not found: ${data.resource}`)),
  }
}

describe("requireFound", () => {
  it("returns value when defined", async () => {
    const errors = createMockErrors()
    const value = { id: "test" }

    const result = await requireFound(value, errors, "Chat")

    expect(result).toBe(value)
    expect(errors.NOT_FOUND).not.toHaveBeenCalled()
  })

  it("resolves and returns async value", async () => {
    const errors = createMockErrors()
    const value = { id: "async" }

    const result = await requireFound(Promise.resolve(value), errors, "Chat")

    expect(result).toBe(value)
    expect(errors.NOT_FOUND).not.toHaveBeenCalled()
  })

  it("throws NOT_FOUND for undefined", async () => {
    const errors = createMockErrors()

    await expect(
      requireFound(undefined, errors, "Chat", "chat_123")
    ).rejects.toThrow("Not found: Chat")

    expect(errors.NOT_FOUND).toHaveBeenCalledWith({
      data: { resource: "Chat", id: "chat_123" },
    })
  })

  it("throws NOT_FOUND for null", async () => {
    const errors = createMockErrors()

    await expect(requireFound(null, errors, "Message")).rejects.toThrow(
      "Not found: Message"
    )

    expect(errors.NOT_FOUND).toHaveBeenCalledWith({
      data: { resource: "Message", id: undefined },
    })
  })

  it("throws NOT_FOUND for async undefined", async () => {
    const errors = createMockErrors()

    await expect(
      requireFound(Promise.resolve(undefined), errors, "User")
    ).rejects.toThrow("Not found: User")
  })

  it("handles falsy but valid values", async () => {
    const errors = createMockErrors()

    const zero = await requireFound(0, errors, "Number")
    expect(zero).toBe(0)

    const empty = await requireFound("", errors, "String")
    expect(empty).toBe("")

    const falseBool = await requireFound(false, errors, "Boolean")
    expect(falseBool).toBe(false)
  })
})
