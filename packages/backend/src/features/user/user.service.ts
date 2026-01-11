import type { UserId } from "@cutsheet/core/features/user/user.schema"
import { and, eq } from "drizzle-orm"
import type { Database } from "#db/helpers"
import { notDeleted, softDeleteRows } from "#db/helpers"
import { user } from "#features/auth/user.table"
import { chats } from "#features/chat/chat.table"
import { getLogger } from "#lib/logger"

const log = getLogger(["user", "service"])

export interface SoftDeleteUserResult {
  chatsDeleted: number
}

export async function softDeleteUser(
  db: Database,
  userId: UserId
): Promise<SoftDeleteUserResult> {
  return await db.transaction(async (tx) => {
    const deletedChats = await softDeleteRows({
      db: tx,
      table: chats,
      where: and(eq(chats.userId, userId), notDeleted(chats.deletedAt)),
    })

    await tx
      .update(user)
      .set({
        deletedAt: new Date(),
        email: `${userId}@deleted.local`,
      })
      .where(eq(user.id, userId))

    const result = {
      chatsDeleted: deletedChats.length,
    }

    log.info("Soft-deleted user: {userId} ({chatsDeleted} chats)", {
      userId,
      ...result,
    })

    return result
  })
}
