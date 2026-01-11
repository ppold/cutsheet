import type { backend } from "../../../alchemy.run"
import type EmailService from "@cutsheet/email/worker"
import type { UserChannel } from "#features/pubsub/user-channel"
import type { ChatAgent } from "#features/chat/chat.agent"
import type { TitleGenerationParams } from "#features/title/title-generation.workflow"

type AlchemyBackendEnv = typeof backend.Env

export type EmailWorker = Service<EmailService>

export type WorkerEnv = Omit<AlchemyBackendEnv, "EMAIL_WORKER" | "ARGON2"> & {
  EMAIL_WORKER: EmailWorker
  ARGON2: Fetcher
  USE_MOCK_AI?: string
  USE_MOCK_IMAGES?: string
  USER_CHANNEL?: DurableObjectNamespace<UserChannel>
  CHAT_AGENT?: DurableObjectNamespace<ChatAgent>
  TITLE_WORKFLOW?: Workflow<TitleGenerationParams>
  ALLOWED_ORIGIN?: string
}

declare module "cloudflare:workers" {
  namespace Cloudflare {
    export interface Env extends WorkerEnv {}
  }
}
