import {
  CHAT_CONTEXT_CONFIG,
  COMPACTION_SYSTEM_PROMPT,
} from "@cutsheet/core/features/chat/chat.config"
import { createAnthropic } from "@ai-sdk/anthropic"
import { generateText, type ModelMessage } from "ai"

const SUMMARIZATION_MODEL = "claude-3-5-haiku-20241022"
const SUMMARIZATION_TIMEOUT_MS = 60_000

export interface CompactionResult {
  messages: ModelMessage[]
  contextSummary: string | null
}

export interface CompactionOptions {
  apiKey: string
  messages: ModelMessage[]
}

export async function compactMessages(
  options: CompactionOptions
): Promise<CompactionResult> {
  const { apiKey, messages } = options
  const { compaction, maxChars } = CHAT_CONTEXT_CONFIG

  const estimateSize = (msgs: ModelMessage[]) => JSON.stringify(msgs).length
  let currentMessages = messages
  let size = estimateSize(currentMessages)

  const pruneThreshold = maxChars * compaction.pruneAt
  const summarizeThreshold = maxChars * compaction.summarizeAt

  if (size > pruneThreshold) {
    currentMessages = pruneToolOutputs(currentMessages, compaction)
    size = estimateSize(currentMessages)
  }

  if (size > summarizeThreshold) {
    return await summarizeMessages(apiKey, currentMessages, compaction)
  }

  return { messages: currentMessages, contextSummary: null }
}

function pruneToolOutputs(
  messages: ModelMessage[],
  config: typeof CHAT_CONTEXT_CONFIG.compaction
): ModelMessage[] {
  const protectedCount = config.preserveRecentTurns * 2

  return messages.map((msg, idx) => {
    if (idx >= messages.length - protectedCount) {
      return msg
    }
    if (msg.role !== "assistant") {
      return msg
    }
    if (typeof msg.content === "string") {
      return msg
    }
    if (!Array.isArray(msg.content)) {
      return msg
    }

    return {
      ...msg,
      content: msg.content.map((part) => {
        if (part.type === "tool-result") {
          const output = part.output
          if (
            typeof output === "object" &&
            output !== null &&
            "type" in output &&
            output.type === "text" &&
            "value" in output &&
            typeof output.value === "string" &&
            output.value.length > config.toolOutputMaxChars
          ) {
            return {
              ...part,
              output: {
                ...output,
                value:
                  output.value.slice(0, config.toolOutputMaxChars) +
                  "\n[truncated]",
              },
            }
          }
        }
        return part
      }),
    }
  })
}

async function summarizeMessages(
  apiKey: string,
  messages: ModelMessage[],
  config: typeof CHAT_CONTEXT_CONFIG.compaction
): Promise<CompactionResult> {
  const protectedCount = config.preserveRecentTurns * 2

  if (messages.length <= protectedCount) {
    return { messages, contextSummary: null }
  }

  const oldMessages = messages.slice(0, -protectedCount)
  const recentMessages = messages.slice(-protectedCount)

  try {
    const conversationText = formatForSummary(oldMessages)
    const summary = await generateSummary(apiKey, conversationText, config)

    return {
      messages: recentMessages,
      contextSummary: summary,
    }
  } catch {
    return { messages, contextSummary: null }
  }
}

function formatForSummary(messages: ModelMessage[]): string {
  return messages
    .map((msg) => {
      const role = msg.role === "user" ? "User" : "Assistant"
      const content = extractTextContent(msg)
      return `${role}: ${content}`
    })
    .join("\n\n")
}

function extractTextContent(msg: ModelMessage): string {
  if (typeof msg.content === "string") {
    return msg.content
  }
  if (!Array.isArray(msg.content)) {
    return "[content]"
  }
  return msg.content
    .map((part) => {
      if (part.type === "text") {
        return part.text
      }
      if (part.type === "tool-call") {
        return `[called ${part.toolName}]`
      }
      if (part.type === "tool-result") {
        return "[tool output]"
      }
      return ""
    })
    .filter(Boolean)
    .join(" ")
}

async function generateSummary(
  apiKey: string,
  conversation: string,
  config: typeof CHAT_CONTEXT_CONFIG.compaction
): Promise<string> {
  const model = createAnthropic({ apiKey })(SUMMARIZATION_MODEL)

  const { text } = await generateText({
    model,
    system: COMPACTION_SYSTEM_PROMPT,
    messages: [{ role: "user", content: conversation }],
    maxOutputTokens: config.summaryMaxTokens,
    abortSignal: AbortSignal.timeout(SUMMARIZATION_TIMEOUT_MS),
  })

  return text.trim()
}
