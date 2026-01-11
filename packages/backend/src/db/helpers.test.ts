import { describe, expect, it } from "vitest"
import { isPostgresUniqueConstraintError } from "./helpers"

describe("isPostgresUniqueConstraintError", () => {
  it("returns true for unique constraint error message", () => {
    const error = new Error("duplicate key value violates unique constraint")

    expect(isPostgresUniqueConstraintError(error)).toBe(true)
  })

  it("returns true for duplicate key error message", () => {
    const error = new Error("Duplicate key error")

    expect(isPostgresUniqueConstraintError(error)).toBe(true)
  })

  it("returns true for unique_violation error", () => {
    const error = new Error("unique_violation: key already exists")

    expect(isPostgresUniqueConstraintError(error)).toBe(true)
  })

  it("returns false for non-Error values", () => {
    expect(isPostgresUniqueConstraintError("string")).toBe(false)
    expect(isPostgresUniqueConstraintError(null)).toBe(false)
    expect(isPostgresUniqueConstraintError(undefined)).toBe(false)
    expect(isPostgresUniqueConstraintError(123)).toBe(false)
    expect(isPostgresUniqueConstraintError({})).toBe(false)
  })

  it("returns false for unrelated errors", () => {
    const error = new Error("Connection refused")

    expect(isPostgresUniqueConstraintError(error)).toBe(false)
  })

  it("is case insensitive", () => {
    const error = new Error("UNIQUE CONSTRAINT violation")

    expect(isPostgresUniqueConstraintError(error)).toBe(true)
  })
})
