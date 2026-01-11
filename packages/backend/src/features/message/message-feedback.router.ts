import { messageFeedbackContract } from "@cutsheet/core/features/message/message-feedback.contract"
import { implement } from "@orpc/server"
import { requireAuth } from "#lib/auth-middleware"
import type { BaseContext } from "#lib/context"
import { requireFound } from "#lib/require-found"
import {
  getFeedbackByChat,
  removeFeedback,
  setFeedback,
} from "./message-feedback.service"

const os = implement(messageFeedbackContract).$context<BaseContext>()

const authMiddleware = os.middleware(async ({ context, next }) =>
  next({ context: await requireAuth(context) })
)

const authenticated = os.use(authMiddleware)

const set = authenticated.set.handler(({ context, input, errors }) =>
  requireFound(setFeedback(context, input), errors, "Chat", input.chatId)
)

const remove = authenticated.remove.handler(async ({ context, input }) => {
  await removeFeedback(context, input)
})

const getByChat = authenticated.getByChat.handler(
  ({ context, input, errors }) =>
    requireFound(
      getFeedbackByChat(context, input),
      errors,
      "Chat",
      input.chatId
    )
)

export const messageFeedbackRouter = os.router({
  set,
  remove,
  getByChat,
})
