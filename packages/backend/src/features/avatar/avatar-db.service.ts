import type { UserId } from "@cutsheet/core/features/user/user.schema"
import { eq } from "drizzle-orm"
import type { Database } from "#db/helpers"
import { user } from "#features/auth/user.table"

export interface AvatarDbData {
  avatarHash: string | null
  avatarPlaceholder: string | null
  avatarOrigin: string | null
  image: string | null
}

export async function getAvatarData(
  db: Database,
  userId: UserId
): Promise<AvatarDbData | undefined> {
  const result = await db
    .select({
      avatarHash: user.avatarHash,
      avatarPlaceholder: user.avatarPlaceholder,
      avatarOrigin: user.avatarOrigin,
      image: user.image,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)

  return result[0]
}

export async function updateAvatarData(
  db: Database,
  userId: UserId,
  data: { avatarHash: string; avatarPlaceholder: string; avatarOrigin: string }
): Promise<void> {
  await db
    .update(user)
    .set({
      avatarHash: data.avatarHash,
      avatarPlaceholder: data.avatarPlaceholder,
      avatarOrigin: data.avatarOrigin,
    })
    .where(eq(user.id, userId))
}

export async function clearAvatarData(
  db: Database,
  userId: UserId
): Promise<void> {
  await db
    .update(user)
    .set({
      avatarHash: null,
      avatarPlaceholder: null,
      avatarOrigin: null,
    })
    .where(eq(user.id, userId))
}
