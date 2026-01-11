import {
  CHAT_ID_PREFIX,
  generateChatId,
} from "@cutsheet/core/features/chat/chat.schema"
import { USER_ID_PREFIX } from "@cutsheet/core/features/user/user.schema"
import { type InferInsertModel, type InferSelectModel, sql } from "drizzle-orm"
import { boolean, index, integer, pgTable, text } from "drizzle-orm/pg-core"
import { softDelete, timestamps, typeIdColumn } from "#db/columns"
import { user } from "#features/auth/user.table"

const chatId = typeIdColumn(CHAT_ID_PREFIX, "id")
  .primaryKey()
  .notNull()
  .$defaultFn(generateChatId)

export const chats = pgTable(
  "chats",
  {
    id: chatId,
    ...timestamps,
    ...softDelete,
    userId: typeIdColumn(USER_ID_PREFIX, "user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    title: text("title"),
    systemPrompt: text("system_prompt"),
    isStarred: boolean("is_starred").default(false).notNull(),
    lastInputTokens: integer("last_input_tokens"),
  },
  (table) => [
    index("chats_user_id_idx").on(table.userId),
    index("chats_user_id_created_at_id_active_idx")
      .on(table.userId, table.createdAt, table.id)
      .where(sql`${table.deletedAt} IS NULL`),
  ]
)

export type InsertChat = InferInsertModel<typeof chats>
export type SelectChat = InferSelectModel<typeof chats>
