import { drizzle } from "drizzle-orm/node-postgres"
import pg from "pg"
import { chats } from "../src/features/chat/chat.table"

async function cleanPRData() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    console.error("DATABASE_URL is required")
    process.exit(1)
  }

  const client = new pg.Client({ connectionString: databaseUrl })
  await client.connect()
  const db = drizzle({ client })

  try {
    const chatResult = await db.delete(chats).returning({ id: chats.id })
    console.log(`✓ Cleaned ${chatResult.length} chats from PR branch`)
  } finally {
    await client.end()
  }
}

cleanPRData().catch((error) => {
  console.error("PR cleanup failed:", error)
  process.exit(1)
})
