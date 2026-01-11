import { generateTypeId, type TypeId, typeIdSchema } from "../../typeid"

export const USER_ID_PREFIX = "user" as const
export type UserId = TypeId<typeof USER_ID_PREFIX>

export function generateUserId(): UserId {
  return generateTypeId(USER_ID_PREFIX)
}

export function asUserId(id: string): UserId {
  return id as UserId
}

export const UserIdSchema = typeIdSchema(USER_ID_PREFIX)
