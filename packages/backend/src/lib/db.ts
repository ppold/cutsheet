import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres"
import pg from "pg"

export interface DatabaseConnection {
  db: NodePgDatabase
  close: () => Promise<void>
  [Symbol.asyncDispose]: () => Promise<void>
}

export async function createDatabase(
  connectionString: string
): Promise<NodePgDatabase> {
  const client = new pg.Client({ connectionString })
  await client.connect()
  return drizzle({ client })
}

export async function createDatabaseWithCleanup(
  connectionString: string
): Promise<DatabaseConnection> {
  const client = new pg.Client({ connectionString })
  await client.connect()
  const close = async () => {
    await client.end()
  }
  return {
    db: drizzle({ client }),
    close,
    [Symbol.asyncDispose]: close,
  }
}
