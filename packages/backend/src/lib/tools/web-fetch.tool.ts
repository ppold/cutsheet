import { tool } from "ai"
import { z } from "zod"

const JINA_READER_BASE = "https://r.jina.ai/"
const TIMEOUT_MS = 30_000

export interface CreateWebFetchToolOptions {
  jinaApiKey?: string
}

export function createWebFetchTool({
  jinaApiKey,
}: CreateWebFetchToolOptions = {}) {
  return tool({
    description:
      "Fetch and read content from a URL. Use this to read articles, documentation, or webpages. Returns clean markdown.",
    inputSchema: z.object({
      url: z.string().describe("The URL to fetch"),
    }),
    execute: async ({ url }) => {
      const headers: Record<string, string> = {
        "X-Return-Format": "markdown",
      }

      if (jinaApiKey) {
        headers.Authorization = `Bearer ${jinaApiKey}`
      }

      const response = await fetch(`${JINA_READER_BASE}${url}`, {
        headers,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })

      if (!response.ok) {
        throw new Error(
          `Failed to fetch: ${response.status} ${response.statusText}`
        )
      }

      const content = await response.text()

      return { url, content }
    },
  })
}
