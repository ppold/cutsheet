import { defineRelations } from "drizzle-orm"
import { account } from "#features/auth/account.table"
import { session } from "#features/auth/session.table"
import { user } from "#features/auth/user.table"
import { verification } from "#features/auth/verification.table"
import { chats } from "#features/chat/chat.table"
import { messageFeedback } from "#features/message/message-feedback.table"

export const relations = defineRelations(
  {
    user,
    session,
    account,
    verification,
    chats,
    messageFeedback,
  },
  (r) => ({
    user: {
      sessions: r.many.session(),
      accounts: r.many.account(),
      chats: r.many.chats(),
      messageFeedback: r.many.messageFeedback(),
    },
    session: {
      user: r.one.user({
        from: r.session.userId,
        to: r.user.id,
      }),
    },
    account: {
      user: r.one.user({
        from: r.account.userId,
        to: r.user.id,
      }),
    },
    chats: {
      user: r.one.user({
        from: r.chats.userId,
        to: r.user.id,
      }),
      messageFeedback: r.many.messageFeedback(),
    },
    messageFeedback: {
      user: r.one.user({
        from: r.messageFeedback.userId,
        to: r.user.id,
      }),
      chat: r.one.chats({
        from: r.messageFeedback.chatId,
        to: r.chats.id,
      }),
    },
  })
)
