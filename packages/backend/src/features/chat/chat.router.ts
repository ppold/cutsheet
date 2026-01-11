import { chatContract } from "@cutsheet/core/features/chat/chat.contract"
import { implement } from "@orpc/server"
import { requireAuth } from "#lib/auth-middleware"
import type { BaseContext } from "#lib/context"
import { requireFound } from "#lib/require-found"
import {
  createChat,
  getChatMetadata,
  listChats,
  softDeleteChat,
  toggleChatStar,
  updateChat,
} from "./chat.service"

const os = implement(chatContract).$context<BaseContext>()

const authMiddleware = os.middleware(async ({ context, next }) =>
  next({ context: await requireAuth(context) })
)

const authenticated = os.use(authMiddleware)

const list = authenticated.list.handler(({ context, input }) =>
  listChats(context, input)
)

const create = authenticated.create.handler(({ context }) =>
  createChat(context)
)

const get = authenticated.get.handler(({ context, input, errors }) =>
  requireFound(getChatMetadata(context, input), errors, "Chat", input.chatId)
)

const update = authenticated.update.handler(({ context, input, errors }) =>
  requireFound(updateChat(context, input), errors, "Chat", input.chatId)
)

const toggleStar = authenticated.toggleStar.handler(
  ({ context, input, errors }) =>
    requireFound(toggleChatStar(context, input), errors, "Chat", input.chatId)
)

const remove = authenticated.remove.handler(async ({ context, input }) => {
  await softDeleteChat(context, input)
})

export const chatRouter = os.router({
  list,
  create,
  get,
  update,
  toggleStar,
  remove,
})
