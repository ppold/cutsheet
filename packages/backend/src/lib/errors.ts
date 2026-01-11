import { authErrors } from "@cutsheet/core/shared/api.schema"
import { ORPCError } from "@orpc/server"

export function unauthorized(): never {
  throw new ORPCError("UNAUTHORIZED", {
    message: authErrors.UNAUTHORIZED.message,
  })
}
