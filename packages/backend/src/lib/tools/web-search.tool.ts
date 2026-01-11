import { tool } from "ai"
import { z } from "zod"
import type { TavilyClient } from "#lib/tavily"

export function createWebSearchTool(tavilyClient: TavilyClient) {
  return tool({
    description:
      "Search the web for current information. Use this when you need up-to-date information, facts, or recent events.",
    inputSchema: z.object({
      query: z.string().describe("The search query"),
    }),
    execute: ({ query }) => tavilyClient.search(query, { includeAnswer: true }),
  })
}
