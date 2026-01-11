import { CHAT_ID_PREFIX } from "@cutsheet/core/features/chat/chat.schema"
import {
  generateMessageFeedbackId,
  MESSAGE_FEEDBACK_ID_PREFIX,
} from "@cutsheet/core/features/message/message-feedback.schema"
import { USER_ID_PREFIX } from "@cutsheet/core/features/user/user.schema"
import type { InferInsertModel, InferSelectModel } from "drizzle-orm"
import { boolean, index, pgTable, text, unique } from "drizzle-orm/pg-core"
import { timestamps, typeIdColumn } from "#db/columns"
import { user } from "#features/auth/user.table"
import { chats } from "#features/chat/chat.table"

const messageFeedbackId = typeIdColumn(MESSAGE_FEEDBACK_ID_PREFIX, "id")
  .primaryKey()
  .notNull()
  .$defaultFn(generateMessageFeedbackId)

export const messageFeedback = pgTable(
  "message_feedback",
  {
    id: messageFeedbackId,
    ...timestamps,
    messageId: text("message_id").notNull(),
    chatId: typeIdColumn(CHAT_ID_PREFIX, "chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    userId: typeIdColumn(USER_ID_PREFIX, "user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    isPositive: boolean("is_positive").notNull(),
  },
  (table) => [
    unique("message_feedback_message_id_user_id_unique").on(
      table.messageId,
      table.userId
    ),
    index("message_feedback_chat_id_idx").on(table.chatId),
  ]
)

export type InsertMessageFeedback = InferInsertModel<typeof messageFeedback>
export type SelectMessageFeedback = InferSelectModel<typeof messageFeedback>
