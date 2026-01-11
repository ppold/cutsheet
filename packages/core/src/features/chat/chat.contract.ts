import { oc } from "@orpc/contract"
import { z } from "zod"
import { authErrors, notFoundErrors } from "../../shared/api.schema"
import {
  createPaginatedResponseSchema,
  PaginationArgsSchema,
} from "../../shared/pagination.schema"
import {
  ChatIdInputSchema,
  ChatSchema,
  CreateChatInputSchema,
  UpdateChatInputSchema,
} from "./chat.schema"

export const chatContract = {
  list: oc
    .route({ method: "GET", path: "/chats" })
    .input(PaginationArgsSchema.optional())
    .output(createPaginatedResponseSchema(ChatSchema))
    .errors({ ...authErrors }),

  create: oc
    .route({ method: "POST", path: "/chats", successStatus: 201 })
    .input(CreateChatInputSchema)
    .output(ChatSchema)
    .errors({ ...authErrors }),

  get: oc
    .route({ method: "GET", path: "/chats/{chatId}" })
    .input(ChatIdInputSchema)
    .output(z.object({ chat: ChatSchema }))
    .errors({ ...authErrors, ...notFoundErrors }),

  update: oc
    .route({ method: "PATCH", path: "/chats/{chatId}" })
    .input(UpdateChatInputSchema)
    .output(ChatSchema)
    .errors({ ...authErrors, ...notFoundErrors }),

  toggleStar: oc
    .route({ method: "POST", path: "/chats/{chatId}/star" })
    .input(ChatIdInputSchema)
    .output(ChatSchema)
    .errors({ ...authErrors, ...notFoundErrors }),

  remove: oc
    .route({ method: "DELETE", path: "/chats/{chatId}", successStatus: 204 })
    .input(ChatIdInputSchema)
    .output(z.void())
    .errors({ ...authErrors }),
}
