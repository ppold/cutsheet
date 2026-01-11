import { describe, expect, it } from "vitest"
import { buildPaginatedResult } from "./cursors"

const testDate = new Date()
const item = (id: string) => ({ id, createdAt: testDate })

describe("buildPaginatedResult", () => {
  it("hasMore=true and slices when rows > limit", () => {
    const result = buildPaginatedResult([item("a"), item("b"), item("c")], 2)

    expect(result.hasMore).toBe(true)
    expect(result.items.map((i) => i.id)).toEqual(["a", "b"])
  })

  it("hasMore=false when rows === limit", () => {
    const result = buildPaginatedResult([item("a"), item("b")], 2)

    expect(result.hasMore).toBe(false)
  })
})
