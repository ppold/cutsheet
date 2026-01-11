import {
  generateUserId,
  USER_ID_PREFIX,
} from "@cutsheet/core/features/user/user.schema"
import { boolean, pgTable, text, varchar } from "drizzle-orm/pg-core"
import { softDelete, timestamps, typeIdColumn } from "#db/columns"

export const user = pgTable("user", {
  id: typeIdColumn(USER_ID_PREFIX, "id")
    .primaryKey()
    .notNull()
    .$defaultFn(generateUserId),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  normalizedEmail: text("normalized_email").unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  avatarHash: text("avatar_hash"),
  avatarPlaceholder: text("avatar_placeholder"),
  avatarOrigin: varchar("avatar_origin", { length: 2048 }),
  ...timestamps,
  ...softDelete,
})
