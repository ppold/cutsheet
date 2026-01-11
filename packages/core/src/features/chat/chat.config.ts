const CONTEXT_MAX_TOKENS = 100_000
const CHARS_PER_TOKEN = 4

export const CHAT_AGENT_CONFIG = {
  maxOutputTokens: 4096,
  maxSteps: 12,
  thinkingBudget: 10_000,
} as const

export const CHAT_CONTEXT_CONFIG = {
  maxTokens: CONTEXT_MAX_TOKENS,
  charsPerToken: CHARS_PER_TOKEN,
  maxChars: CONTEXT_MAX_TOKENS * CHARS_PER_TOKEN,

  ui: {
    showAt: 0.5,
    warnAt: 0.8,
    dangerAt: 0.95,
  },

  compaction: {
    pruneAt: 0.7,
    summarizeAt: 0.85,
    preserveRecentTurns: 2,
    toolOutputMaxChars: 500,
    summaryMaxTokens: 2000,
  },
} as const

export const COMPACTION_SYSTEM_PROMPT = `You are a conversation summarizer. Provide a detailed but concise summary that preserves:
- What was done
- What is currently being worked on
- What needs to be done next
- Key user requests, constraints, or preferences that should persist
- Important technical decisions and why they were made

Your summary should be comprehensive enough to provide context but concise enough to be quickly understood.`
