import { z } from "zod"
import { generateTypeId, type TypeId, typeIdSchema } from "../../typeid"

export const CHAT_ID_PREFIX = "chat" as const
export type ChatId = TypeId<typeof CHAT_ID_PREFIX>

export function generateChatId(): ChatId {
  return generateTypeId(CHAT_ID_PREFIX)
}

export const ChatIdSchema = typeIdSchema(CHAT_ID_PREFIX)

export const ChatSchema = z.object({
  id: ChatIdSchema,
  userId: z.string(),
  title: z.string().max(255).nullable(),
  systemPrompt: z.string().max(10_000).nullable(),
  isStarred: z.boolean(),
  lastInputTokens: z.number().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullable(),
})
export type Chat = z.infer<typeof ChatSchema>

export const ChatIdInputSchema = z.object({
  chatId: ChatIdSchema,
})
export type ChatIdInput = z.infer<typeof ChatIdInputSchema>

export const CreateChatInputSchema = z.object({})
export type CreateChatInput = z.infer<typeof CreateChatInputSchema>

export const UpdateChatInputSchema = ChatSchema.pick({
  title: true,
})
  .partial()
  .extend({ chatId: ChatIdSchema })
export type UpdateChatInput = z.infer<typeof UpdateChatInputSchema>
