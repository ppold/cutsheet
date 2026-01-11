"use client"

import type { UIMessage } from "ai"
import {
  ChevronDownIcon,
  ExternalLinkIcon,
  GlobeIcon,
  LoaderIcon,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { memo, useState } from "react"
import { cn } from "#lib/utils"

type MessagePart = UIMessage["parts"][number]
export type ToolPart = Extract<MessagePart, { type: `tool-${string}` }>

export function isToolPart(part: MessagePart): part is ToolPart {
  return part.type.startsWith("tool-")
}

interface WebSearchResult {
  title: string
  url: string
  content: string
  score: number
  publishedDate?: string
}

interface WebSearchOutput {
  query: string
  answer?: string
  results: WebSearchResult[]
}

export interface ToolInvocationProps {
  part: ToolPart
  className?: string
}

function getToolName(part: ToolPart): string {
  return part.type.replace("tool-", "")
}

export const ToolInvocation = memo(function ToolInvocation({
  part,
  className,
}: ToolInvocationProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const toolName = getToolName(part)
  const isStreaming =
    part.state === "input-streaming" || part.state === "input-available"
  const hasError = part.state === "output-error"
  const hasOutput = part.state === "output-available"

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-card text-card-foreground",
        hasError && "border-destructive/50 bg-destructive/5",
        className
      )}
    >
      <button
        aria-expanded={isExpanded}
        className={cn(
          "flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors",
          "hover:bg-accent/50",
          isExpanded && "border-b"
        )}
        onClick={() => setIsExpanded(!isExpanded)}
        type="button"
      >
        <ToolIcon className="size-4 shrink-0" toolName={toolName} />
        <span className="flex-1 font-medium">
          <ToolLabel part={part} toolName={toolName} />
        </span>
        {isStreaming ? (
          <LoaderIcon className="size-4 shrink-0 animate-spin text-muted-foreground" />
        ) : (
          <ChevronDownIcon
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              isExpanded && "rotate-180"
            )}
          />
        )}
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="p-3">
              {hasError && part.errorText && (
                <p className="text-destructive text-sm">{part.errorText}</p>
              )}
              {hasOutput && (
                <ToolOutput output={part.output} toolName={toolName} />
              )}
              {isStreaming && (
                <p className="text-muted-foreground text-sm">
                  {toolName === "webSearch" ? "Searching..." : "Running..."}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

function ToolIcon({
  toolName,
  className,
}: {
  toolName: string
  className?: string
}) {
  switch (toolName) {
    case "webSearch":
      return <GlobeIcon className={cn("text-blue-500", className)} />
    default:
      return <GlobeIcon className={cn("text-muted-foreground", className)} />
  }
}

function ToolLabel({ toolName, part }: { toolName: string; part: ToolPart }) {
  const input = part.input as { query?: string } | undefined

  switch (toolName) {
    case "webSearch": {
      const query = input?.query
      if (query) {
        return (
          <>
            Searched for{" "}
            <span className="text-muted-foreground">"{query}"</span>
          </>
        )
      }
      return "Web Search"
    }
    default:
      return toolName
  }
}

function ToolOutput({
  toolName,
  output,
}: {
  toolName: string
  output: unknown
}) {
  switch (toolName) {
    case "webSearch":
      return <WebSearchResults output={output as WebSearchOutput} />
    default:
      return (
        <pre className="overflow-x-auto text-xs">
          {JSON.stringify(output, null, 2)}
        </pre>
      )
  }
}

function WebSearchResults({ output }: { output: WebSearchOutput }) {
  if (!output?.results?.length) {
    return null
  }

  return (
    <div className="space-y-3">
      {output.answer && (
        <p className="text-muted-foreground text-sm">{output.answer}</p>
      )}
      <div className="space-y-2">
        {output.results.map((result, index) => (
          <WebSearchResultItem key={result.url || index} result={result} />
        ))}
      </div>
    </div>
  )
}

function WebSearchResultItem({ result }: { result: WebSearchResult }) {
  const hostname = (() => {
    try {
      return new URL(result.url).hostname.replace("www.", "")
    } catch {
      return result.url
    }
  })()

  return (
    <a
      className="block rounded-md border p-3 transition-colors hover:bg-accent/50"
      href={result.url}
      rel="noopener noreferrer"
      target="_blank"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm">{result.title}</p>
          <p className="flex items-center gap-1 text-muted-foreground text-xs">
            <ExternalLinkIcon className="size-3 shrink-0" />
            {hostname}
          </p>
          <p className="mt-1 line-clamp-2 text-muted-foreground text-xs">
            {result.content}
          </p>
        </div>
      </div>
    </a>
  )
}
