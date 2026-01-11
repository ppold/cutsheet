import { hash } from "@node-rs/argon2"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/node-postgres"
import pg from "pg"
import { account } from "../src/features/auth/account.table"
import { user } from "../src/features/auth/user.table"

const DEV_USER = {
  email: "test@example.com",
  password: "examplepassword",
  name: "Test User",
}

const ARGON2_OPTIONS = {
  memoryCost: 46_104,
  timeCost: 1,
  parallelism: 1,
  outputLen: 32,
}

async function seedDevUser() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    console.error("DATABASE_URL is required")
    process.exit(1)
  }

  const client = new pg.Client({ connectionString: databaseUrl })
  await client.connect()
  const db = drizzle({ client })

  try {
    const existing = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, DEV_USER.email))
      .limit(1)

    if (existing.length > 0) {
      console.log("✓ Dev user already exists")
      return
    }

    const passwordHash = await hash(
      DEV_USER.password.normalize("NFKC"),
      ARGON2_OPTIONS
    )

    const [insertedUser] = await db
      .insert(user)
      .values({
        email: DEV_USER.email,
        emailVerified: true,
        name: DEV_USER.name,
      })
      .returning({ id: user.id })

    if (!insertedUser) {
      throw new Error("Failed to insert user")
    }

    await db.insert(account).values({
      userId: insertedUser.id,
      accountId: insertedUser.id,
      providerId: "credential",
      password: passwordHash,
    })

    console.log("✓ Dev user created successfully")
  } finally {
    await client.end()
  }
}

seedDevUser().catch((error) => {
  console.error("Seed failed:", error)
  process.exit(1)
})
