import {
  ACCOUNT_ID_PREFIX,
  generateAccountId,
} from "@cutsheet/core/features/auth/auth.schema"
import { USER_ID_PREFIX } from "@cutsheet/core/features/user/user.schema"
import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { timestamps, typeIdColumn } from "#db/columns"
import { user } from "./user.table"

export const account = pgTable(
  "account",
  {
    id: typeIdColumn(ACCOUNT_ID_PREFIX, "id")
      .primaryKey()
      .notNull()
      .$defaultFn(generateAccountId),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: typeIdColumn(USER_ID_PREFIX, "user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
      mode: "date",
      precision: 3,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
      mode: "date",
      precision: 3,
    }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (table) => [index("account_user_id_idx").on(table.userId)]
)
