import { env as baseEnv, introspectWorkflowInstance } from "cloudflare:test"
import type { ChatId } from "@cutsheet/core/features/chat/chat.schema"
import type { UserId } from "@cutsheet/core/features/user/user.schema"
import { describe, expect, it } from "vitest"
import type { TitleGenerationParams } from "./title-generation.workflow"

interface TestEnv {
  TITLE_WORKFLOW: Workflow<TitleGenerationParams>
}

const env = baseEnv as typeof baseEnv & TestEnv

describe("TitleGenerationWorkflow", () => {
  // biome-ignore lint/suspicious/noSkippedTests: https://github.com/cloudflare/workers-sdk/issues/10600
  describe.skip("workflow execution (introspectWorkflowInstance hangs in CI)", () => {
    it("generates title through mocked step", async () => {
      const instanceId = `test-title-${crypto.randomUUID()}`
      await using instance = await introspectWorkflowInstance(
        env.TITLE_WORKFLOW,
        instanceId
      )

      await instance.modify(async (m) => {
        await m.mockStepResult({ name: "generate-title" }, "Test Chat Title")
      })

      const params: TitleGenerationParams = {
        chatId: "chat_01jgj4xp5h5q6k2c3n8r7t0m0v" as ChatId,
        userId: "user_01jgj4xp5h5q6k2c3n8r7t0m0v" as UserId,
        userText: "Hello, how are you?",
        assistantText: "I'm doing well, thank you for asking!",
      }

      await env.TITLE_WORKFLOW.create({ id: instanceId, params })

      const titleResult = await instance.waitForStepResult({
        name: "generate-title",
      })
      expect(titleResult).toBe("Test Chat Title")
    })

    it("handles empty title by returning null", async () => {
      const instanceId = `test-empty-${crypto.randomUUID()}`
      await using instance = await introspectWorkflowInstance(
        env.TITLE_WORKFLOW,
        instanceId
      )

      await instance.modify(async (m) => {
        await m.mockStepResult({ name: "generate-title" }, "   ")
      })

      const params: TitleGenerationParams = {
        chatId: "chat_01jgj4xp5h5q6k2c3n8r7t0m0v" as ChatId,
        userId: "user_01jgj4xp5h5q6k2c3n8r7t0m0v" as UserId,
        userText: "Hello",
        assistantText: "Hi",
      }

      await env.TITLE_WORKFLOW.create({ id: instanceId, params })

      await instance.waitForStatus("complete")
    })

    it("retries generate-title step on failure", async () => {
      const instanceId = `test-retry-${crypto.randomUUID()}`
      await using instance = await introspectWorkflowInstance(
        env.TITLE_WORKFLOW,
        instanceId
      )

      await instance.modify(async (m) => {
        await m.mockStepError(
          { name: "generate-title" },
          new Error("AI service unavailable"),
          2
        )
        await m.mockStepResult({ name: "generate-title" }, "Recovered Title")
      })

      const params: TitleGenerationParams = {
        chatId: "chat_01jgj4xp5h5q6k2c3n8r7t0m0v" as ChatId,
        userId: "user_01jgj4xp5h5q6k2c3n8r7t0m0v" as UserId,
        userText: "Test message",
        assistantText: "Test response",
      }

      await env.TITLE_WORKFLOW.create({ id: instanceId, params })

      const titleResult = await instance.waitForStepResult({
        name: "generate-title",
      })
      expect(titleResult).toBe("Recovered Title")
    })

    it("proceeds without realtime broadcast when not configured", async () => {
      const instanceId = `test-no-realtime-${crypto.randomUUID()}`
      await using instance = await introspectWorkflowInstance(
        env.TITLE_WORKFLOW,
        instanceId
      )

      await instance.modify(async (m) => {
        await m.mockStepResult({ name: "generate-title" }, "No Realtime Title")
        await m.mockStepResult({ name: "update-chat" }, undefined)
        await m.mockStepResult({ name: "publish-channel-event" }, null)
      })

      const params: TitleGenerationParams = {
        chatId: "chat_01jgj4xp5h5q6k2c3n8r7t0m0v" as ChatId,
        userId: "user_01jgj4xp5h5q6k2c3n8r7t0m0v" as UserId,
        userText: "Test",
        assistantText: "Response",
      }

      await env.TITLE_WORKFLOW.create({ id: instanceId, params })

      await expect(instance.waitForStatus("complete")).resolves.not.toThrow()
    })
  })
})
