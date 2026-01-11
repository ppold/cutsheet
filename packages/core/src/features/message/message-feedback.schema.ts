import { z } from "zod"
import { generateTypeId, type TypeId, typeIdSchema } from "../../typeid"
import { ChatIdSchema } from "../chat/chat.schema"

export const MESSAGE_FEEDBACK_ID_PREFIX = "mfb" as const
export type MessageFeedbackId = TypeId<typeof MESSAGE_FEEDBACK_ID_PREFIX>

export function generateMessageFeedbackId(): MessageFeedbackId {
  return generateTypeId(MESSAGE_FEEDBACK_ID_PREFIX)
}

export const MessageFeedbackIdSchema = typeIdSchema(MESSAGE_FEEDBACK_ID_PREFIX)

export const MessageFeedbackSchema = z.object({
  id: MessageFeedbackIdSchema,
  messageId: z.string(),
  chatId: ChatIdSchema,
  userId: z.string(),
  isPositive: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})
export type MessageFeedback = z.infer<typeof MessageFeedbackSchema>

export const SetFeedbackInputSchema = z.object({
  chatId: ChatIdSchema,
  messageId: z.string().min(1),
  isPositive: z.boolean(),
})
export type SetFeedbackInput = z.infer<typeof SetFeedbackInputSchema>

export const RemoveFeedbackInputSchema = z.object({
  chatId: ChatIdSchema,
  messageId: z.string().min(1),
})
export type RemoveFeedbackInput = z.infer<typeof RemoveFeedbackInputSchema>

export const GetFeedbackInputSchema = z.object({
  chatId: ChatIdSchema,
})
export type GetFeedbackInput = z.infer<typeof GetFeedbackInputSchema>

export const FeedbackMapSchema = z.record(z.string(), z.boolean())
export type FeedbackMap = z.infer<typeof FeedbackMapSchema>
