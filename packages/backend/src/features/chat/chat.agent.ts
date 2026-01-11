import { CHAT_AGENT_CONFIG } from "@cutsheet/core/features/chat/chat.config"
import type { ChatId } from "@cutsheet/core/features/chat/chat.schema"
import {
  generateMessageId,
  isTextPart,
} from "@cutsheet/core/features/message/message.schema"
import type { UserId } from "@cutsheet/core/features/user/user.schema"
import { createAnthropic } from "@ai-sdk/anthropic"
import { AIChatAgent } from "@cloudflare/ai-chat"
import type { Connection, ConnectionContext } from "agents"
import {
  convertToModelMessages,
  type StreamTextOnFinishCallback,
  stepCountIs,
  streamText,
  type ToolSet,
  type UIMessage,
} from "ai"
import { eq } from "drizzle-orm"
import type { Database } from "#db/helpers"
import { chats } from "#features/chat/chat.table"
import { publishToUserChannel } from "#features/pubsub/user-channel"
import type { TitleGenerationParams } from "#features/title/title-generation.workflow"
import { AI_DEFAULT_MODEL } from "#lib/ai"
import { type Auth, createAuth } from "#lib/auth"
import { compactMessages } from "#lib/compaction"
import { createDatabase } from "#lib/db"
import { DoomLoopDetector } from "#lib/doom-loop"
import { createMockModel } from "#lib/mock-ai"
import { createTavilyClient } from "#lib/tavily"
import { createWebFetchTool } from "#lib/tools/web-fetch.tool"
import { createWebSearchTool } from "#lib/tools/web-search.tool"
import type { WorkerEnv } from "../../env.d"

interface ChatAgentState {
  chatId: ChatId | null
  userId: string | null
  systemPrompt: string | null
}

function extractText(msg: UIMessage): string {
  return msg.parts
    .filter(isTextPart)
    .map((p) => p.text)
    .join(" ")
}

export class ChatAgent extends AIChatAgent<WorkerEnv, ChatAgentState> {
  override observability = undefined

  override initialState: ChatAgentState = {
    chatId: null,
    userId: null,
    systemPrompt: null,
  }

  private getDb(): Promise<Database> {
    return createDatabase(this.env.DB.connectionString)
  }

  private getAuth(db: Database): Auth {
    return createAuth({
      db,
      secret: this.env.BETTER_AUTH_SECRET,
      baseURL: this.env.BETTER_AUTH_URL,
      r2: this.env.R2,
      argon2: this.env.ARGON2,
      emailWorker: this.env.EMAIL_WORKER,
    })
  }

  private _tools?: ToolSet

  private get tools(): ToolSet {
    if (!this._tools) {
      this._tools = {
        ...(this.env.TAVILY_API_KEY && {
          webSearch: createWebSearchTool(
            createTavilyClient({ apiKey: this.env.TAVILY_API_KEY })
          ),
        }),
        webFetch: createWebFetchTool({ jinaApiKey: this.env.JINA_API_KEY }),
      }
    }
    return this._tools
  }

  override async onChatMessage(
    onFinish: StreamTextOnFinishCallback<ToolSet>
  ): Promise<Response | undefined> {
    const useMock = this.env.USE_MOCK_AI === "true"
    const model = useMock
      ? createMockModel()
      : createAnthropic({ apiKey: this.env.ANTHROPIC_API_KEY })(
          AI_DEFAULT_MODEL
        )

    const doomDetector = new DoomLoopDetector()
    const rawMessages = await convertToModelMessages(this.messages)
    const { messages, contextSummary } = useMock
      ? { messages: rawMessages, contextSummary: null }
      : await compactMessages({
          apiKey: this.env.ANTHROPIC_API_KEY,
          messages: rawMessages,
        })

    const systemPrompt = this.buildSystemPrompt(contextSummary)

    const { maxOutputTokens, maxSteps } = CHAT_AGENT_CONFIG

    const result = streamText({
      model,
      system: systemPrompt,
      messages,
      tools: this.tools,
      maxOutputTokens,
      maxRetries: 3,
      stopWhen: stepCountIs(maxSteps),
      prepareStep: ({ stepNumber }) => {
        const { detected, toolName } = doomDetector.isLooping()
        if (detected) {
          console.warn(`ChatAgent: doom loop detected for tool ${toolName}`)
          return { toolChoice: "none" }
        }
        if (stepNumber >= maxSteps - 1) {
          return { toolChoice: "none" }
        }
        return {}
      },
      onStepFinish: ({ toolCalls }) => {
        for (const tc of toolCalls) {
          doomDetector.record(tc.toolName, tc.input)
        }
      },
      providerOptions: {
        anthropic: {
          thinking: {
            type: "disabled",
          },
        },
      },
      onFinish: async (event) => {
        if (!event.text && event.finishReason === "tool-calls") {
          console.warn("ChatAgent: step limit reached without final text", {
            stepCount: event.steps.length,
            finishReason: event.finishReason,
          })
        }
        onFinish(event)
        await this.onResponseComplete(event.text, event.usage?.inputTokens)
      },
    })

    return result.toUIMessageStreamResponse({
      generateMessageId,
    })
  }

  private buildSystemPrompt(contextSummary: string | null): string | undefined {
    const base = this.state.systemPrompt
    if (!contextSummary) {
      return base ?? undefined
    }
    const contextBlock = `<previous_context>\n${contextSummary}\n</previous_context>`
    return base ? `${base}\n\n${contextBlock}` : contextBlock
  }

  private async onResponseComplete(
    assistantText: string,
    inputTokens?: number
  ): Promise<void> {
    const { chatId, userId } = this.state
    if (!(chatId && userId)) {
      return
    }

    try {
      const db = await this.getDb()
      await this.updateChatWithUsage(db, chatId, inputTokens)
      await this.maybeTriggerTitleGeneration(db, chatId, userId, assistantText)

      if (inputTokens !== undefined) {
        await publishToUserChannel(this.env, userId, "chat.usage_updated", {
          chatId,
          inputTokens,
        })
      }
    } catch (error) {
      console.error("ChatAgent: post-response sync failed", error)
    }
  }

  override async saveMessages(newMessages: UIMessage[]): Promise<void> {
    await super.saveMessages(newMessages)

    const { chatId } = this.state
    if (!chatId) {
      return
    }

    try {
      const db = await this.getDb()
      await this.updateChatTimestamp(db, chatId)
    } catch (error) {
      console.error("ChatAgent: timestamp update failed", error)
    }
  }

  private async updateChatTimestamp(
    db: Database,
    chatId: ChatId
  ): Promise<void> {
    await db
      .update(chats)
      .set({ updatedAt: new Date() })
      .where(eq(chats.id, chatId))
  }

  private async updateChatWithUsage(
    db: Database,
    chatId: ChatId,
    inputTokens?: number
  ): Promise<void> {
    await db
      .update(chats)
      .set({
        updatedAt: new Date(),
        ...(inputTokens !== undefined && { lastInputTokens: inputTokens }),
      })
      .where(eq(chats.id, chatId))
  }

  private async maybeTriggerTitleGeneration(
    db: Database,
    chatId: ChatId,
    userId: string,
    assistantText: string
  ): Promise<void> {
    const workflow = this.env.TITLE_WORKFLOW as
      | Workflow<TitleGenerationParams>
      | undefined
    if (!workflow) {
      return
    }

    const [chat] = await db
      .select({ title: chats.title })
      .from(chats)
      .where(eq(chats.id, chatId))
      .limit(1)

    if (chat?.title) {
      return
    }

    const userMessage = this.messages.find((m) => m.role === "user")
    if (!userMessage) {
      return
    }

    await workflow.create({
      id: `title-${chatId}`,
      params: {
        chatId,
        userId: userId as UserId,
        userText: extractText(userMessage),
        assistantText,
      },
    })
  }

  override async onConnect(
    connection: Connection,
    ctx: ConnectionContext
  ): Promise<void> {
    const url = new URL(ctx.request.url)
    const chatId = url.searchParams.get("chatId") as ChatId | null
    const systemPrompt = url.searchParams.get("systemPrompt")

    if (!chatId) {
      connection.close(4000, "Missing chatId parameter")
      return
    }

    const result = await this.authenticateAndAuthorize(ctx.request, chatId)
    if (!result.success) {
      connection.close(result.code, result.reason)
      return
    }

    this.setState({ chatId, userId: result.userId, systemPrompt })
  }

  private async authenticateAndAuthorize(
    request: Request,
    chatId: ChatId
  ): Promise<
    | { success: true; userId: string }
    | { success: false; code: number; reason: string }
  > {
    try {
      const db = await this.getDb()
      const auth = this.getAuth(db)
      const session = await auth.api.getSession({ headers: request.headers })

      if (!session?.user?.id) {
        return { success: false, code: 4001, reason: "Authentication failed" }
      }

      const [chat] = await db
        .select({ userId: chats.userId, deletedAt: chats.deletedAt })
        .from(chats)
        .where(eq(chats.id, chatId))
        .limit(1)

      if (!chat || chat.deletedAt) {
        return { success: false, code: 4004, reason: "Chat not found" }
      }

      if (chat.userId !== session.user.id) {
        return { success: false, code: 4003, reason: "Access denied" }
      }

      return { success: true, userId: session.user.id }
    } catch (error) {
      console.error("ChatAgent: auth check failed", error)
      return { success: false, code: 4001, reason: "Authentication failed" }
    }
  }
}
