import { CHAT_CONTEXT_CONFIG } from "@cutsheet/core/features/chat/chat.config"
import { memo, useMemo } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/ui/tooltip"
import { cn } from "#lib/utils"

// Claude vision: tokens = (width * height) / 750, max ~1600 for 1.15MP images
const IMAGE_TOKENS_ESTIMATE = 1600

interface ContextUsageProps {
  actualInputTokens?: number | null
  pendingText?: string
  pendingImageCount?: number
  className?: string
}

function estimatePendingTokens(text?: string, imageCount?: number): number {
  let tokens = 0

  if (text) {
    tokens += Math.ceil(text.length / CHAT_CONTEXT_CONFIG.charsPerToken)
  }

  if (imageCount) {
    tokens += imageCount * IMAGE_TOKENS_ESTIMATE
  }

  return tokens
}

function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) {
    return `${(tokens / 1_000_000).toFixed(1)}M`
  }
  if (tokens >= 1000) {
    return `${(tokens / 1000).toFixed(0)}K`
  }
  return String(tokens)
}

export const ContextUsage = memo(function ContextUsage({
  actualInputTokens,
  pendingText,
  pendingImageCount,
  className,
}: ContextUsageProps) {
  const { usedTokens, percentage, variant } = useMemo(() => {
    const actual = actualInputTokens ?? 0
    const pending = estimatePendingTokens(pendingText, pendingImageCount)
    const used = actual + pending
    const pct = used / CHAT_CONTEXT_CONFIG.maxTokens
    const { ui } = CHAT_CONTEXT_CONFIG
    let v: "normal" | "warning" | "danger" = "normal"
    if (pct >= ui.dangerAt) {
      v = "danger"
    } else if (pct >= ui.warnAt) {
      v = "warning"
    }
    return { usedTokens: used, percentage: pct, variant: v }
  }, [actualInputTokens, pendingText, pendingImageCount])

  if (percentage < CHAT_CONTEXT_CONFIG.ui.showAt) {
    return null
  }

  const variantStyles = {
    normal: "text-muted-foreground",
    warning: "text-warning-muted-foreground",
    danger: "text-destructive-muted-foreground",
  }

  const ringStyles = {
    normal: "stroke-muted-foreground/30",
    warning: "stroke-warning-muted",
    danger: "stroke-destructive-muted",
  }

  const progressStyles = {
    normal: "stroke-muted-foreground",
    warning: "stroke-warning-muted-foreground",
    danger: "stroke-destructive-muted-foreground",
  }

  const circumference = 2 * Math.PI * 6
  const offset = circumference * (1 - Math.min(percentage, 1))

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          className={cn(
            "flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors hover:bg-muted/50",
            variantStyles[variant],
            className
          )}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="size-4"
            fill="none"
            viewBox="0 0 16 16"
          >
            <circle
              className={ringStyles[variant]}
              cx="8"
              cy="8"
              r="6"
              strokeWidth="2"
            />
            <circle
              className={progressStyles[variant]}
              cx="8"
              cy="8"
              r="6"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              strokeWidth="2"
              transform="rotate(-90 8 8)"
            />
          </svg>
          <span>{Math.round(percentage * 100)}%</span>
        </button>
      </TooltipTrigger>
      <TooltipContent className="text-xs" side="top">
        <div className="space-y-1">
          <div className="font-medium">Context Usage</div>
          <div className="text-muted-foreground">
            {formatTokens(usedTokens)} /{" "}
            {formatTokens(CHAT_CONTEXT_CONFIG.maxTokens)} tokens
          </div>
        </div>
      </TooltipContent>
    </Tooltip>
  )
})
