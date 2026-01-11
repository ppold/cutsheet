import type { UserId } from "@cutsheet/core/features/user/user.schema"
import type { ResponseHeadersPluginContext } from "@orpc/server/plugins"
import type { LanguageModel } from "ai"
import type { Database } from "#db/helpers"
import type { Auth } from "#lib/auth"
import type { Logger } from "#lib/logger"
import type { WorkerEnv } from "../env"

export interface BaseContext extends ResponseHeadersPluginContext {
  db: Database
  auth: Auth
  env: WorkerEnv
  request: Request
  headers: Headers
  model: LanguageModel
  log: Logger
  waitUntil: (promise: Promise<unknown>) => void
}

export interface Context extends BaseContext {
  userId: UserId
}
