import type {
  FeedbackMap,
  GetFeedbackInput,
  MessageFeedback,
  RemoveFeedbackInput,
  SetFeedbackInput,
} from "@cutsheet/core/features/message/message-feedback.schema"
import { generateMessageFeedbackId } from "@cutsheet/core/features/message/message-feedback.schema"
import { and, eq } from "drizzle-orm"
import { getChatById } from "#features/chat/chat.service"
import type { Context } from "#lib/context"
import { messageFeedback } from "./message-feedback.table"

export async function setFeedback(
  ctx: Context,
  input: SetFeedbackInput
): Promise<MessageFeedback | undefined> {
  const chat = await getChatById(ctx, input.chatId)
  if (!chat) {
    return undefined
  }

  const [feedback] = await ctx.db
    .insert(messageFeedback)
    .values({
      id: generateMessageFeedbackId(),
      messageId: input.messageId,
      chatId: input.chatId,
      userId: ctx.userId,
      isPositive: input.isPositive,
    })
    .onConflictDoUpdate({
      target: [messageFeedback.messageId, messageFeedback.userId],
      set: {
        isPositive: input.isPositive,
        updatedAt: new Date(),
      },
    })
    .returning()

  ctx.log.info("Feedback set: {messageId} {isPositive}", {
    messageId: input.messageId,
    isPositive: input.isPositive,
  })
  return feedback
}

export async function removeFeedback(
  ctx: Context,
  input: RemoveFeedbackInput
): Promise<boolean> {
  const chat = await getChatById(ctx, input.chatId)
  if (!chat) {
    return false
  }

  const result = await ctx.db
    .delete(messageFeedback)
    .where(
      and(
        eq(messageFeedback.messageId, input.messageId),
        eq(messageFeedback.chatId, input.chatId),
        eq(messageFeedback.userId, ctx.userId)
      )
    )
    .returning()

  if (result.length > 0) {
    ctx.log.info("Feedback removed: {messageId}", {
      messageId: input.messageId,
    })
    return true
  }
  return false
}

export async function getFeedbackByChat(
  ctx: Context,
  input: GetFeedbackInput
): Promise<FeedbackMap | undefined> {
  const chat = await getChatById(ctx, input.chatId)
  if (!chat) {
    return undefined
  }

  const rows = await ctx.db
    .select({
      messageId: messageFeedback.messageId,
      isPositive: messageFeedback.isPositive,
    })
    .from(messageFeedback)
    .where(
      and(
        eq(messageFeedback.chatId, input.chatId),
        eq(messageFeedback.userId, ctx.userId)
      )
    )

  const feedbackMap: FeedbackMap = {}
  for (const row of rows) {
    feedbackMap[row.messageId] = row.isPositive
  }
  return feedbackMap
}
