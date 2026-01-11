import { createAnthropic } from "@ai-sdk/anthropic"
import { generateText, type LanguageModel } from "ai"
import { createMockModel } from "./mock-ai"

export const AI_DEFAULT_MODEL = "claude-sonnet-4-20250514"

const AI_TITLE_MAX_TOKENS = 60
const AI_TITLE_MAX_LENGTH = 255
const AI_TITLE_PROMPT_CONTEXT_LENGTH = 500
const AI_TITLE_TIMEOUT_MS = 30_000

export interface CreateModelOptions {
  apiKey: string
  model?: string
  useMock?: boolean
}

export function createModel(options: CreateModelOptions): LanguageModel {
  const { apiKey, model = AI_DEFAULT_MODEL, useMock } = options
  if (useMock) {
    return createMockModel()
  }
  return createAnthropic({ apiKey })(model)
}

export interface GenerateTitleOptions {
  model: LanguageModel
  userText: string
  assistantText: string
  timeoutMs?: number
}

export async function generateTitle(
  options: GenerateTitleOptions
): Promise<string> {
  const {
    model,
    userText,
    assistantText,
    timeoutMs = AI_TITLE_TIMEOUT_MS,
  } = options

  const { text } = await generateText({
    model,
    messages: [
      {
        role: "user",
        content: `Generate a short title (max 50 chars) for this conversation. Return ONLY the title, nothing else.

User: ${userText.slice(0, AI_TITLE_PROMPT_CONTEXT_LENGTH)}
Assistant: ${assistantText.slice(0, AI_TITLE_PROMPT_CONTEXT_LENGTH)}`,
      },
    ],
    maxOutputTokens: AI_TITLE_MAX_TOKENS,
    abortSignal: AbortSignal.timeout(timeoutMs),
  })

  return text.trim().slice(0, AI_TITLE_MAX_LENGTH)
}
