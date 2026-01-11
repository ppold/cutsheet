import { describe, expect, it } from "vitest"
import { decodeCursor, encodeCursor } from "./pagination.schema"

describe("decodeCursor", () => {
  it("returns null for null/undefined input", () => {
    expect(decodeCursor(null)).toBeNull()
    expect(decodeCursor(undefined)).toBeNull()
  })

  it("decodes a valid cursor", () => {
    const cursor = {
      timestamp: new Date("2025-01-01T00:00:00.000Z"),
      id: "abc123",
    }
    const encoded = encodeCursor(cursor)

    const decoded = decodeCursor(encoded)

    expect(decoded).toEqual(cursor)
  })

  it("returns null for malformed input", () => {
    expect(decodeCursor("not-valid-base64!!!")).toBeNull()
  })

  it("returns null for valid JSON with wrong shape", () => {
    const missingId = btoa(
      JSON.stringify({ timestamp: "2025-01-01T00:00:00.000Z" })
    )
    expect(decodeCursor(missingId)).toBeNull()
  })
})
