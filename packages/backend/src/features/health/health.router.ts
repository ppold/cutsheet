import { healthContract } from "@cutsheet/core/features/health/health.contract"
import { implement } from "@orpc/server"
import { sql } from "drizzle-orm"
import type { BaseContext } from "#lib/context"

const os = implement(healthContract).$context<BaseContext>()

const check = os.check.handler(async ({ context }) => {
  try {
    await context.db.execute(sql`SELECT 1`)
    return { status: "ok", timestamp: Date.now(), db: "ok" }
  } catch (error) {
    context.log.error("Health check failed: {error}", { error })
    return { status: "degraded", timestamp: Date.now(), db: "error" }
  }
})

export const healthRouter = os.router({ check })
