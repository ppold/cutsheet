import { z } from "zod"

// Types
export interface PaginatedResult<T> {
  items: T[]
  nextCursor: string | null
  prevCursor: string | null
  hasMore: boolean
}

export interface PaginationCursor {
  timestamp: Date
  id: string
}

// Constants
export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

// Schemas
export const PaginationArgsSchema = z.object({
  after: z.string().nullable().optional(),
  before: z.string().nullable().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})
export type PaginationArgs = z.infer<typeof PaginationArgsSchema>

const PaginationCursorSchema = z.object({
  timestamp: z.coerce.date(),
  id: z.string(),
})

export function encodeCursor(cursor: PaginationCursor): string {
  return btoa(
    JSON.stringify({
      timestamp: cursor.timestamp.toISOString(),
      id: cursor.id,
    })
  )
}

export function decodeCursor(
  encodedCursor: string | null | undefined
): PaginationCursor | null {
  if (!encodedCursor) {
    return null
  }

  try {
    const parsed = JSON.parse(atob(encodedCursor))
    return PaginationCursorSchema.parse(parsed)
  } catch {
    return null
  }
}

export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(
  itemSchema: T
) {
  return z.object({
    items: z.array(itemSchema),
    nextCursor: z.string().nullable(),
    prevCursor: z.string().nullable(),
    hasMore: z.boolean(),
  })
}
