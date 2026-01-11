const TAVILY_API_URL = "https://api.tavily.com/search"
const DEFAULT_TIMEOUT_MS = 30_000

export interface TavilySearchOptions {
  searchDepth?: "basic" | "advanced"
  maxResults?: number
  includeAnswer?: boolean
  timeout?: number
}

export interface TavilySearchResult {
  title: string
  url: string
  content: string
  score: number
  publishedDate?: string
}

export interface TavilySearchResponse {
  query: string
  answer?: string
  results: TavilySearchResult[]
}

export interface TavilyClient {
  search: (
    query: string,
    options?: TavilySearchOptions
  ) => Promise<TavilySearchResponse>
}

export function createTavilyClient({
  apiKey,
}: {
  apiKey: string
}): TavilyClient {
  return {
    search: async (query, options = {}) => {
      const {
        searchDepth = "basic",
        maxResults = 5,
        includeAnswer = false,
        timeout = DEFAULT_TIMEOUT_MS,
      } = options

      const response = await fetch(TAVILY_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          query,
          search_depth: searchDepth,
          max_results: maxResults,
          include_answer: includeAnswer,
          include_raw_content: false,
        }),
        signal: AbortSignal.timeout(timeout),
      })

      if (!response.ok) {
        const text = await response.text()
        throw new Error(`Tavily API error: ${response.status} - ${text}`)
      }

      const data = (await response.json()) as {
        query: string
        answer?: string
        results: Array<{
          title: string
          url: string
          content: string
          score: number
          published_date?: string
        }>
      }

      return {
        query: data.query,
        answer: data.answer,
        results: data.results.map((r) => ({
          title: r.title,
          url: r.url,
          content: r.content,
          score: r.score,
          publishedDate: r.published_date,
        })),
      }
    },
  }
}
