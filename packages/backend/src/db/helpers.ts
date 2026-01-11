import {
  type InferInsertModel,
  type InferSelectModel,
  isNull,
  type SQL,
} from "drizzle-orm"
import type { NodePgDatabase } from "drizzle-orm/node-postgres"
import type { PgAsyncTransaction, PgColumn, PgTable } from "drizzle-orm/pg-core"

export type Database = NodePgDatabase

// biome-ignore lint/suspicious/noExplicitAny: Transaction generics are complex, using any like drizzle-plus and other libs
type Transaction = PgAsyncTransaction<any, any, any>

export type DatabaseOrTransaction = Database | Transaction

interface SoftDeletable {
  deletedAt: unknown
}

export interface InsertRowParams<T extends PgTable> {
  db: DatabaseOrTransaction
  table: T
  input: InferInsertModel<T>
}

export interface UpdateRowParams<T extends PgTable> {
  db: DatabaseOrTransaction
  table: T
  where: SQL | undefined
  input: Partial<InferInsertModel<T>>
}

export interface SoftDeleteRowParams<
  T extends PgTable & { _: { columns: SoftDeletable } },
> {
  db: DatabaseOrTransaction
  table: T
  where: SQL | undefined
}

export interface SelectRowParams<T extends PgTable> {
  db: DatabaseOrTransaction
  table: T
  where: SQL | undefined
}

export async function insertRow<T extends PgTable>({
  db,
  table,
  input,
}: InsertRowParams<T>): Promise<InferSelectModel<T>> {
  const [result] = await db.insert(table).values(input).returning()
  return result as InferSelectModel<T>
}

export async function updateRow<T extends PgTable>({
  db,
  table,
  where,
  input,
}: UpdateRowParams<T>): Promise<InferSelectModel<T> | undefined> {
  const results = (await db
    .update(table)
    .set(input)
    .where(where)
    .returning()) as InferSelectModel<T>[]
  return results[0]
}

export async function softDeleteRow<
  T extends PgTable & { _: { columns: SoftDeletable } },
>({
  db,
  table,
  where,
}: SoftDeleteRowParams<T>): Promise<InferSelectModel<T> | undefined> {
  const results = (await db
    .update(table)
    .set({ deletedAt: new Date() } as Partial<InferInsertModel<T>>)
    .where(where)
    .returning()) as InferSelectModel<T>[]
  return results[0]
}

export async function softDeleteRows<
  T extends PgTable & { _: { columns: SoftDeletable } },
>({
  db,
  table,
  where,
}: SoftDeleteRowParams<T>): Promise<InferSelectModel<T>[]> {
  const result = await db
    .update(table)
    .set({ deletedAt: new Date() } as Partial<InferInsertModel<T>>)
    .where(where)
    .returning()
  return result as InferSelectModel<T>[]
}

export async function selectRow<T extends PgTable>({
  db,
  table,
  where,
}: SelectRowParams<T>): Promise<InferSelectModel<T> | undefined> {
  const result = await db
    .select()
    // biome-ignore lint/suspicious/noExplicitAny: Drizzle .from() doesn't accept generic PgTable
    .from(table as any)
    .where(where)
    .limit(1)
  return result[0] as InferSelectModel<T> | undefined
}

export function isPostgresUniqueConstraintError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false
  }
  const message = error.message.toLowerCase()
  return (
    message.includes("unique constraint") ||
    message.includes("duplicate key") ||
    message.includes("unique_violation")
  )
}

export function notDeleted(column: PgColumn): SQL {
  return isNull(column)
}
