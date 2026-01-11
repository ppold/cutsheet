import { asUserId } from "@cutsheet/core/features/user/user.schema"
import type { BaseContext, Context } from "#lib/context"
import { unauthorized } from "#lib/errors"

export async function requireAuth(context: BaseContext): Promise<Context> {
  const sessionData = await context.auth.api.getSession({
    headers: context.headers,
  })

  if (!(sessionData?.session && sessionData?.user)) {
    unauthorized()
  }

  return {
    ...context,
    userId: asUserId(sessionData.user.id),
  }
}
