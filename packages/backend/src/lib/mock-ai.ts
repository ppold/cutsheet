import type { LanguageModel, LanguageModelUsage } from "ai"

/**
 * Mock language model for testing that returns canned responses
 * without calling the real API.
 */
export function createMockModel(): LanguageModel {
  return {
    specificationVersion: "v3",
    provider: "mock",
    modelId: "mock-model",
    supportedUrls: {},

    // biome-ignore lint/suspicious/useAwait: Required by LanguageModel interface
    async doGenerate() {
      const mockText = "This is a mock AI response for testing."
      return {
        content: [{ type: "text" as const, text: mockText }],
        text: mockText,
        usage: createMockUsage(),
        finishReason: "stop" as const,
        rawResponse: { headers: {} },
        warnings: [],
      }
    },

    // biome-ignore lint/suspicious/useAwait: Required by LanguageModel interface
    async doStream() {
      const mockText = "This is a mock AI response for testing."

      // Create a properly typed stream that matches AI SDK expectations
      const stream = new ReadableStream({
        start(controller) {
          // Send text delta
          controller.enqueue({
            type: "text-delta" as const,
            textDelta: mockText,
            delta: mockText, // AI SDK transform expects this field
          })

          // Send finish event with all required fields including steps array
          controller.enqueue({
            type: "finish" as const,
            finishReason: "stop" as const,
            usage: createMockUsage(),
            warnings: [],
            steps: [],
          })

          controller.close()
        },
      })

      return {
        stream,
        rawCall: { rawPrompt: null, rawSettings: {} },
        rawResponse: { headers: {} },
        warnings: [],
      }
    },
  } as unknown as LanguageModel
}

function createMockUsage(): LanguageModelUsage {
  return {
    inputTokens: 10,
    inputTokenDetails: {
      noCacheTokens: undefined,
      cacheReadTokens: undefined,
      cacheWriteTokens: undefined,
    },
    outputTokens: 8,
    outputTokenDetails: {
      textTokens: undefined,
      reasoningTokens: undefined,
    },
    totalTokens: 18,
  }
}
