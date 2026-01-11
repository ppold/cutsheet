export type TimeGroup =
  | "today"
  | "yesterday"
  | "previous7Days"
  | "previous30Days"
  | "older"

export const TIME_GROUP_LABELS: Record<TimeGroup, string> = {
  today: "Today",
  yesterday: "Yesterday",
  previous7Days: "Previous 7 Days",
  previous30Days: "Previous 30 Days",
  older: "Older",
}

export const TIME_GROUP_ORDER: TimeGroup[] = [
  "today",
  "yesterday",
  "previous7Days",
  "previous30Days",
  "older",
]

function getDateString(date: Date, timezone?: string): string {
  return date.toLocaleDateString("en-CA", { timeZone: timezone })
}

function getDaysDiff(date: Date, now: Date, timezone?: string): number {
  const dateStr = getDateString(date, timezone)
  const nowStr = getDateString(now, timezone)

  const dateDay = new Date(`${dateStr}T00:00:00Z`)
  const nowDay = new Date(`${nowStr}T00:00:00Z`)

  return Math.floor(
    (nowDay.getTime() - dateDay.getTime()) / (1000 * 60 * 60 * 24)
  )
}

export function getTimeGroup(
  date: Date,
  now: Date = new Date(),
  timezone?: string
): TimeGroup {
  const daysDiff = getDaysDiff(date, now, timezone)

  if (daysDiff <= 0) {
    return "today"
  }
  if (daysDiff === 1) {
    return "yesterday"
  }
  if (daysDiff <= 7) {
    return "previous7Days"
  }
  if (daysDiff <= 30) {
    return "previous30Days"
  }
  return "older"
}

export function groupByTime<T extends { updatedAt: string }>(
  items: T[],
  timezone?: string,
  now: Date = new Date()
): Map<TimeGroup, T[]> {
  const groups = new Map<TimeGroup, T[]>()

  for (const item of items) {
    const group = getTimeGroup(new Date(item.updatedAt), now, timezone)
    const existing = groups.get(group) ?? []
    existing.push(item)
    groups.set(group, existing)
  }

  return groups
}
