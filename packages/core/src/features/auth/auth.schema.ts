import { generateTypeId, type TypeId, typeIdSchema } from "../../typeid"
import { USER_ID_PREFIX } from "../user/user.schema"

export const SESSION_ID_PREFIX = "sess" as const
export type SessionId = TypeId<typeof SESSION_ID_PREFIX>

export function generateSessionId(): SessionId {
  return generateTypeId(SESSION_ID_PREFIX)
}

export const SessionIdSchema = typeIdSchema(SESSION_ID_PREFIX)

export const ACCOUNT_ID_PREFIX = "acct" as const
export type AccountId = TypeId<typeof ACCOUNT_ID_PREFIX>

export function generateAccountId(): AccountId {
  return generateTypeId(ACCOUNT_ID_PREFIX)
}

export const AccountIdSchema = typeIdSchema(ACCOUNT_ID_PREFIX)

export const VERIFICATION_ID_PREFIX = "ver" as const
export type VerificationId = TypeId<typeof VERIFICATION_ID_PREFIX>

export function generateVerificationId(): VerificationId {
  return generateTypeId(VERIFICATION_ID_PREFIX)
}

export const VerificationIdSchema = typeIdSchema(VERIFICATION_ID_PREFIX)

export const AUTH_MODEL_PREFIXES = {
  user: USER_ID_PREFIX,
  session: SESSION_ID_PREFIX,
  account: ACCOUNT_ID_PREFIX,
  verification: VERIFICATION_ID_PREFIX,
} as const
