import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getTimeGroup, groupByTime } from "./time-groups"

describe("getTimeGroup", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2025-06-15T12:00:00Z"))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("returns 'today' for dates from today", () => {
    const today = new Date("2025-06-15T08:00:00Z")
    expect(getTimeGroup(today)).toBe("today")
  })

  it("returns 'today' for local midnight date", () => {
    const todayStart = new Date(2025, 5, 15, 0, 0, 0)
    expect(getTimeGroup(todayStart)).toBe("today")
  })

  it("returns 'yesterday' for dates from yesterday", () => {
    const yesterday = new Date("2025-06-14T18:00:00Z")
    expect(getTimeGroup(yesterday)).toBe("yesterday")
  })

  it("returns 'previous7Days' for dates within last week", () => {
    const threeDaysAgo = new Date("2025-06-12T12:00:00Z")
    expect(getTimeGroup(threeDaysAgo)).toBe("previous7Days")

    const sixDaysAgo = new Date("2025-06-09T12:00:00Z")
    expect(getTimeGroup(sixDaysAgo)).toBe("previous7Days")
  })

  it("returns 'previous30Days' for dates within last month", () => {
    const twoWeeksAgo = new Date("2025-06-01T12:00:00Z")
    expect(getTimeGroup(twoWeeksAgo)).toBe("previous30Days")

    const twentyDaysAgo = new Date("2025-05-26T12:00:00Z")
    expect(getTimeGroup(twentyDaysAgo)).toBe("previous30Days")
  })

  it("returns 'older' for dates older than 30 days", () => {
    const twoMonthsAgo = new Date("2025-04-01T12:00:00Z")
    expect(getTimeGroup(twoMonthsAgo)).toBe("older")

    const lastYear = new Date("2024-06-15T12:00:00Z")
    expect(getTimeGroup(lastYear)).toBe("older")
  })
})

describe("groupByTime", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2025-06-15T12:00:00Z"))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("groups items by time periods", () => {
    const items = [
      { id: "1", updatedAt: "2025-06-15T10:00:00Z" },
      { id: "2", updatedAt: "2025-06-14T10:00:00Z" },
      { id: "3", updatedAt: "2025-06-10T10:00:00Z" },
      { id: "4", updatedAt: "2025-06-01T10:00:00Z" },
      { id: "5", updatedAt: "2025-04-01T10:00:00Z" },
    ]

    const groups = groupByTime(items)

    expect(groups.get("today")?.map((i) => i.id)).toEqual(["1"])
    expect(groups.get("yesterday")?.map((i) => i.id)).toEqual(["2"])
    expect(groups.get("previous7Days")?.map((i) => i.id)).toEqual(["3"])
    expect(groups.get("previous30Days")?.map((i) => i.id)).toEqual(["4"])
    expect(groups.get("older")?.map((i) => i.id)).toEqual(["5"])
  })

  it("handles empty array", () => {
    const groups = groupByTime([])
    expect(groups.size).toBe(0)
  })

  it("groups multiple items in same period", () => {
    const items = [
      { id: "1", updatedAt: "2025-06-15T10:00:00Z" },
      { id: "2", updatedAt: "2025-06-15T08:00:00Z" },
      { id: "3", updatedAt: "2025-06-15T06:00:00Z" },
    ]

    const groups = groupByTime(items)

    expect(groups.get("today")?.map((i) => i.id)).toEqual(["1", "2", "3"])
    expect(groups.size).toBe(1)
  })
})
