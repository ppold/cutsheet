import type {
  Chat,
  ChatId,
  ChatIdInput,
  UpdateChatInput,
} from "@cutsheet/core/features/chat/chat.schema"
import type { UserId } from "@cutsheet/core/features/user/user.schema"
import type {
  PaginatedResult,
  PaginationArgs,
} from "@cutsheet/core/shared/pagination.schema"
import { and, desc, eq, isNull } from "drizzle-orm"
import type { NodePgDatabase } from "drizzle-orm/node-postgres"
import { buildPaginatedResult, buildPaginationConditions } from "#db/cursors"
import {
  insertRow,
  notDeleted,
  selectRow,
  softDeleteRow,
  updateRow,
} from "#db/helpers"
import type { Context } from "#lib/context"
import { chats } from "./chat.table"

export async function createChat(ctx: Context): Promise<Chat> {
  const chat = await insertRow({
    db: ctx.db,
    table: chats,
    input: { userId: ctx.userId, title: null, systemPrompt: null },
  })
  ctx.log.info("Chat created: {chatId}", { chatId: chat.id })
  return chat
}

export function getChatById(
  ctx: Context,
  chatId: ChatId
): Promise<Chat | undefined> {
  return selectRow({
    db: ctx.db,
    table: chats,
    where: and(
      eq(chats.id, chatId),
      eq(chats.userId, ctx.userId),
      notDeleted(chats.deletedAt)
    ),
  })
}

export interface ChatMetadataResult {
  chat: Chat
}

export async function getChatMetadata(
  ctx: Context,
  input: ChatIdInput
): Promise<ChatMetadataResult | undefined> {
  const chat = await getChatById(ctx, input.chatId)
  if (!chat) {
    return undefined
  }
  return { chat }
}

export async function listChats(
  ctx: Context,
  input?: PaginationArgs
): Promise<PaginatedResult<Chat>> {
  const { limit, afterCondition, beforeCondition } = buildPaginationConditions(
    { timestamp: chats.createdAt, id: chats.id },
    input ?? {}
  )

  const rows = await ctx.db
    .select()
    .from(chats)
    .where(
      and(
        eq(chats.userId, ctx.userId),
        notDeleted(chats.deletedAt),
        afterCondition,
        beforeCondition
      )
    )
    .orderBy(desc(chats.createdAt), desc(chats.id))
    .limit(limit + 1)

  return buildPaginatedResult(rows, limit)
}

export async function updateChat(
  ctx: Context,
  input: UpdateChatInput
): Promise<Chat | undefined> {
  const { chatId, ...updates } = input
  if (Object.keys(updates).length === 0) {
    return undefined
  }
  const chat = await updateRow({
    db: ctx.db,
    table: chats,
    where: and(
      eq(chats.id, chatId),
      eq(chats.userId, ctx.userId),
      notDeleted(chats.deletedAt)
    ),
    input: updates,
  })
  if (chat) {
    ctx.log.info("Chat updated: {chatId}", { chatId: chat.id })
  } else {
    ctx.log.warn("Chat update failed: {chatId} {userId}", {
      chatId,
      userId: ctx.userId,
    })
  }
  return chat
}

export async function toggleChatStar(
  ctx: Context,
  input: ChatIdInput
): Promise<Chat | undefined> {
  const chat = await getChatById(ctx, input.chatId)
  if (!chat) {
    return undefined
  }

  const updated = await updateRow({
    db: ctx.db,
    table: chats,
    where: and(
      eq(chats.id, input.chatId),
      eq(chats.userId, ctx.userId),
      notDeleted(chats.deletedAt)
    ),
    input: { isStarred: !chat.isStarred },
  })

  if (updated) {
    ctx.log.info("Chat star toggled: {chatId} -> {isStarred}", {
      chatId: updated.id,
      isStarred: updated.isStarred,
    })
  }

  return updated
}

export async function softDeleteChat(
  ctx: Context,
  input: ChatIdInput
): Promise<Chat | undefined> {
  const chat = await softDeleteRow({
    db: ctx.db,
    table: chats,
    where: and(
      eq(chats.id, input.chatId),
      eq(chats.userId, ctx.userId),
      notDeleted(chats.deletedAt)
    ),
  })

  if (chat) {
    ctx.log.info("Chat deleted: {chatId}", { chatId: chat.id })
  } else {
    ctx.log.warn("Chat delete failed: {chatId} {userId}", {
      chatId: input.chatId,
      userId: ctx.userId,
    })
  }
  return chat
}

export async function dbUpdateChatTitle(
  db: NodePgDatabase,
  chatId: ChatId,
  userId: UserId,
  title: string
): Promise<void> {
  await db
    .update(chats)
    .set({ title })
    .where(
      and(
        eq(chats.id, chatId),
        eq(chats.userId, userId),
        isNull(chats.deletedAt)
      )
    )
}
