import {
  generateSessionId,
  SESSION_ID_PREFIX,
} from "@cutsheet/core/features/auth/auth.schema"
import { USER_ID_PREFIX } from "@cutsheet/core/features/user/user.schema"
import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { timestamps, typeIdColumn } from "#db/columns"
import { user } from "./user.table"

export const session = pgTable(
  "session",
  {
    id: typeIdColumn(SESSION_ID_PREFIX, "id")
      .primaryKey()
      .notNull()
      .$defaultFn(generateSessionId),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
      precision: 3,
    }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: typeIdColumn(USER_ID_PREFIX, "user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (table) => [index("session_user_id_idx").on(table.userId)]
)
