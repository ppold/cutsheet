import {
  DEFAULT_PAGE_SIZE,
  decodeCursor,
  encodeCursor,
  MAX_PAGE_SIZE,
  type PaginatedResult,
  type PaginationArgs,
  type PaginationCursor,
} from "@cutsheet/core/shared/pagination.schema"
import { and, eq, gt, lt, or, type SQL } from "drizzle-orm"
import type { PgColumn } from "drizzle-orm/pg-core"

export interface CursorColumns<
  TTimestamp extends PgColumn = PgColumn,
  TId extends PgColumn = PgColumn,
> {
  timestamp: TTimestamp
  id: TId
}

export interface Cursorable {
  createdAt: Date
  id: string
}

function buildCursorCondition(
  columns: CursorColumns,
  cursor: PaginationCursor | null,
  direction: "after" | "before"
): SQL | undefined {
  if (!cursor) {
    return
  }

  const timestampOp = direction === "after" ? lt : gt
  const idOp = direction === "after" ? lt : gt

  return or(
    timestampOp(columns.timestamp, cursor.timestamp),
    and(eq(columns.timestamp, cursor.timestamp), idOp(columns.id, cursor.id))
  )
}

export interface PaginationConditions {
  limit: number
  afterCondition: SQL | undefined
  beforeCondition: SQL | undefined
}

export function buildPaginationConditions(
  columns: CursorColumns,
  args: PaginationArgs
): PaginationConditions {
  const limit = Math.min(args.limit ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE)
  return {
    limit,
    afterCondition: buildCursorCondition(
      columns,
      decodeCursor(args.after),
      "after"
    ),
    beforeCondition: buildCursorCondition(
      columns,
      decodeCursor(args.before),
      "before"
    ),
  }
}

export function buildPaginatedResult<T extends Cursorable>(
  rows: T[],
  limit: number
): PaginatedResult<T> {
  const hasMore = rows.length > limit
  const items = hasMore ? rows.slice(0, limit) : rows
  const lastItem = items.at(-1)
  const firstItem = items[0]

  return {
    items,
    nextCursor: lastItem
      ? encodeCursor({ timestamp: lastItem.createdAt, id: lastItem.id })
      : null,
    prevCursor: firstItem
      ? encodeCursor({ timestamp: firstItem.createdAt, id: firstItem.id })
      : null,
    hasMore,
  }
}
