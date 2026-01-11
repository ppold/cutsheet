import {
  WorkflowEntrypoint,
  type WorkflowEvent,
  type WorkflowStep,
} from "cloudflare:workers"
import type { ChatId } from "@cutsheet/core/features/chat/chat.schema"
import type { UserId } from "@cutsheet/core/features/user/user.schema"
import { dbUpdateChatTitle } from "#features/chat/chat.service"
import { publishToUserChannel } from "#features/pubsub/user-channel"
import { createModel, generateTitle } from "#lib/ai"
import { createDatabaseWithCleanup } from "#lib/db"
import { getLogger } from "#lib/logger"
import type { WorkerEnv } from "../../env"

const logger = getLogger(["workflow", "title-generation"])

export interface TitleGenerationParams {
  chatId: ChatId
  userId: UserId
  userText: string
  assistantText: string
}

const STEP_CONFIG = {
  retries: {
    limit: 3,
    delay: "2 seconds" as const,
    backoff: "exponential" as const,
  },
  timeout: "30 seconds" as const,
}

export class TitleGenerationWorkflow extends WorkflowEntrypoint<
  WorkerEnv,
  TitleGenerationParams
> {
  override async run(
    event: WorkflowEvent<TitleGenerationParams>,
    step: WorkflowStep
  ): Promise<string | null> {
    const { chatId, userId, userText, assistantText } = event.payload

    const title = await step.do("generate-title", STEP_CONFIG, async () => {
      const model = createModel({
        apiKey: this.env.ANTHROPIC_API_KEY,
        useMock: this.env.USE_MOCK_AI === "true",
      })
      return await generateTitle({ model, userText, assistantText })
    })

    const trimmedTitle = title?.trim()
    if (!trimmedTitle) {
      logger.warn`Empty title generated for chat ${chatId}`
      return null
    }

    await step.do("update-chat", STEP_CONFIG, async () => {
      await using conn = await createDatabaseWithCleanup(
        this.env.DB.connectionString
      )
      await dbUpdateChatTitle(conn.db, chatId, userId, trimmedTitle)
    })

    await step.do(
      "publish-channel-event",
      { retries: { limit: 1, delay: "1 second", backoff: "constant" } },
      async () => {
        const result = await publishToUserChannel(
          this.env,
          userId,
          "chat.title_updated",
          { chatId, title: trimmedTitle }
        )

        if (!result) {
          return null
        }

        if (result.failed > 0) {
          logger.warn`Broadcast partially failed: sent=${result.sent} failed=${result.failed} errors=${result.errors.join(", ")}`
        }
        return result
      }
    )

    return trimmedTitle
  }
}
