import { oc } from "@orpc/contract"
import { z } from "zod"
import { authErrors, notFoundErrors } from "../../shared/api.schema"
import {
  FeedbackMapSchema,
  GetFeedbackInputSchema,
  MessageFeedbackSchema,
  RemoveFeedbackInputSchema,
  SetFeedbackInputSchema,
} from "./message-feedback.schema"

export const messageFeedbackContract = {
  set: oc
    .route({ method: "POST", path: "/chats/{chatId}/feedback" })
    .input(SetFeedbackInputSchema)
    .output(MessageFeedbackSchema)
    .errors({ ...authErrors, ...notFoundErrors }),

  remove: oc
    .route({
      method: "DELETE",
      path: "/chats/{chatId}/feedback",
      successStatus: 204,
    })
    .input(RemoveFeedbackInputSchema)
    .output(z.void())
    .errors({ ...authErrors }),

  getByChat: oc
    .route({ method: "GET", path: "/chats/{chatId}/feedback" })
    .input(GetFeedbackInputSchema)
    .output(FeedbackMapSchema)
    .errors({ ...authErrors, ...notFoundErrors }),
}
