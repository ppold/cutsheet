import {
  generateVerificationId,
  VERIFICATION_ID_PREFIX,
} from "@cutsheet/core/features/auth/auth.schema"
import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { timestamps, typeIdColumn } from "#db/columns"

export const verification = pgTable(
  "verification",
  {
    id: typeIdColumn(VERIFICATION_ID_PREFIX, "id")
      .primaryKey()
      .notNull()
      .$defaultFn(generateVerificationId),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
      precision: 3,
    }).notNull(),
    ...timestamps,
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
)
