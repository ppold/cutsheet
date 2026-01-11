import { CHAT_CONTEXT_CONFIG } from "@cutsheet/core/features/chat/chat.config"
import type { ModelMessage } from "ai"
import { describe, expect, it, vi } from "vitest"
import { compactMessages } from "./compaction"

vi.mock("ai", () => ({
  generateText: vi.fn().mockResolvedValue({ text: "Mocked summary" }),
}))

const { maxChars, compaction } = CHAT_CONTEXT_CONFIG
const pruneThreshold = maxChars * compaction.pruneAt
const summarizeThreshold = maxChars * compaction.summarizeAt

function createMessage(
  role: "user" | "assistant",
  content: string
): ModelMessage {
  return { role, content }
}

function estimateSize(messages: ModelMessage[]): number {
  return JSON.stringify(messages).length
}

describe("compactMessages", () => {
  describe("when messages are small", () => {
    it("returns messages unchanged", async () => {
      const messages: ModelMessage[] = [
        createMessage("user", "Hello"),
        createMessage("assistant", "Hi there!"),
      ]

      const result = await compactMessages({
        apiKey: "test-key",
        messages,
      })

      expect(result.messages).toEqual(messages)
      expect(result.contextSummary).toBeNull()
    })
  })

  describe("when messages exceed prune threshold", () => {
    it("truncates long tool outputs in older messages", async () => {
      const longOutput = "x".repeat(compaction.toolOutputMaxChars + 100)
      const messages: ModelMessage[] = []

      for (let i = 0; i < 10; i++) {
        messages.push(createMessage("user", `Request ${i}`))
        messages.push({
          role: "assistant",
          content: [
            {
              type: "tool-result",
              toolCallId: `id-${i}`,
              toolName: "test-tool",
              output: { type: "text", value: longOutput },
            },
          ],
        })
      }

      const paddingNeeded = pruneThreshold - estimateSize(messages) + 1000
      if (paddingNeeded > 0) {
        messages[0] = createMessage("user", "x".repeat(paddingNeeded))
      }

      const result = await compactMessages({
        apiKey: "test-key",
        messages,
      })

      const oldMessage = result.messages[1] as ModelMessage & {
        content: Array<{ type: string; output?: { value: string } }>
      }

      if (Array.isArray(oldMessage.content)) {
        const toolResult = oldMessage.content.find(
          (p) => p.type === "tool-result"
        )
        if (toolResult?.output?.value) {
          expect(toolResult.output.value.length).toBeLessThanOrEqual(
            compaction.toolOutputMaxChars + 15
          )
          expect(toolResult.output.value).toContain("[truncated]")
        }
      }
    })

    it("preserves tool outputs in recent messages", async () => {
      const longOutput = "x".repeat(compaction.toolOutputMaxChars + 100)
      const messages: ModelMessage[] = []

      const paddingSize = Math.floor(pruneThreshold / 2)
      messages.push(createMessage("user", "p".repeat(paddingSize)))

      for (let i = 0; i < compaction.preserveRecentTurns; i++) {
        messages.push(createMessage("user", `Recent request ${i}`))
        messages.push({
          role: "assistant",
          content: [
            {
              type: "tool-result",
              toolCallId: `recent-${i}`,
              toolName: "test-tool",
              output: { type: "text", value: longOutput },
            },
          ],
        })
      }

      const result = await compactMessages({
        apiKey: "test-key",
        messages,
      })

      const recentMessages = result.messages.slice(
        -compaction.preserveRecentTurns * 2
      )
      for (const msg of recentMessages) {
        if (msg.role === "assistant" && Array.isArray(msg.content)) {
          const toolResult = msg.content.find((p) => p.type === "tool-result")
          if (toolResult && "output" in toolResult) {
            const output = toolResult.output as { value: string }
            expect(output.value).toBe(longOutput)
          }
        }
      }
    })
  })

  describe("when messages exceed summarize threshold", () => {
    it("returns summary and recent messages only", async () => {
      const messages: ModelMessage[] = []

      const messageCount = 20
      for (let i = 0; i < messageCount; i++) {
        const contentSize = Math.ceil(summarizeThreshold / messageCount) + 100
        messages.push(createMessage("user", "u".repeat(contentSize)))
        messages.push(createMessage("assistant", "a".repeat(contentSize)))
      }

      const result = await compactMessages({
        apiKey: "test-key",
        messages,
      })

      expect(result.contextSummary).toBe("Mocked summary")
      expect(result.messages.length).toBe(compaction.preserveRecentTurns * 2)
    })
  })

  describe("message content extraction", () => {
    it("handles string content", async () => {
      const messages: ModelMessage[] = [
        { role: "user", content: "Simple string" },
        { role: "assistant", content: "Simple response" },
      ]

      const result = await compactMessages({
        apiKey: "test-key",
        messages,
      })

      expect(result.messages).toEqual(messages)
    })

    it("handles array content with text parts", async () => {
      const messages: ModelMessage[] = [
        { role: "user", content: "Hello" },
        {
          role: "assistant",
          content: [{ type: "text", text: "Response text" }],
        },
      ]

      const result = await compactMessages({
        apiKey: "test-key",
        messages,
      })

      expect(result.messages).toEqual(messages)
    })

    it("handles array content with tool calls", async () => {
      const messages: ModelMessage[] = [
        { role: "user", content: "Search for something" },
        {
          role: "assistant",
          content: [
            {
              type: "tool-call",
              toolCallId: "1",
              toolName: "search",
              input: {},
            },
          ],
        },
      ]

      const result = await compactMessages({
        apiKey: "test-key",
        messages,
      })

      expect(result.messages).toEqual(messages)
    })
  })
})
