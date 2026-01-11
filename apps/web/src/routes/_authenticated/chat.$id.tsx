import { useSuspenseQuery } from "@tanstack/react-query"
import {
  createFileRoute,
  type ErrorComponentProps,
  Link,
} from "@tanstack/react-router"
import type { UIMessage } from "ai"
import {
  AlertCircle,
  CheckIcon,
  CopyIcon,
  GlobeIcon,
  ImageOff,
  LoaderIcon,
  RefreshCwIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  WrenchIcon,
} from "lucide-react"
import { memo, Suspense, useEffect, useMemo, useRef, useState } from "react"
import {
  ChainOfThought,
  ChainOfThoughtContent,
  ChainOfThoughtHeader,
  ChainOfThoughtStep,
} from "#components/ai-elements/chain-of-thought"
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "#components/ai-elements/conversation"
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "#components/ai-elements/message"
import {
  isToolPart,
  type ToolPart,
} from "#components/ai-elements/tool-invocation"
import { ChatInput } from "#components/chat-input"
import { ErrorBoundary } from "#components/error-boundary"
import { Button } from "#components/ui/button"
import { Skeleton } from "#components/ui/skeleton"
import {
  consumePendingFirstMessage,
  getPendingFirstMessage,
} from "#lib/pending-message"
import { cn } from "#lib/utils"
import { feedbackQueryOptions, useMessageFeedback } from "./-chat/chat.feedback"
import { type ChatMessage, chatQueryOptions, useChat } from "./-chat/chat.hooks"

export const Route = createFileRoute("/_authenticated/chat/$id")({
  loader: async ({ context: { queryClient }, params }) => {
    queryClient.prefetchQuery(feedbackQueryOptions(params.id))
    const { chat } = await queryClient.ensureQueryData(
      chatQueryOptions(params.id)
    )
    return { crumb: chat?.title ?? "New chat" }
  },
  pendingMinMs: 0,
  pendingMs: 0,
  component: ChatPage,
  errorComponent: ChatError,
})

function ChatPage() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<ChatPending />}>
        <ChatPageContent />
      </Suspense>
    </ErrorBoundary>
  )
}

function ChatPageContent() {
  const { id } = Route.useParams()
  const { data } = useSuspenseQuery(chatQueryOptions(id))

  return <ChatView chatId={data.chat.id} key={data.chat.id} />
}

interface ChatViewProps {
  chatId: string
}

function ChatView({ chatId }: ChatViewProps) {
  const pendingMessageSentRef = useRef(false)
  const { messages, sendMessage, status, stop, regenerate, isReady } = useChat({
    chatId,
  })
  const { feedbackMap, toggleFeedback } = useMessageFeedback(chatId)

  useEffect(() => {
    if (
      pendingMessageSentRef.current ||
      !getPendingFirstMessage() ||
      !isReady
    ) {
      return
    }
    const pendingMessage = consumePendingFirstMessage()
    if (pendingMessage) {
      pendingMessageSentRef.current = true
      sendMessage(pendingMessage)
    }
  }, [sendMessage, isReady])

  const handleSubmit = (message: ChatMessage) => {
    if (status === "streaming" || status === "submitted") {
      stop()
      return
    }
    sendMessage(message)
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl gap-4 px-4 py-4">
          {messages.map((message: UIMessage, index: number) => (
            <MessageBubble
              feedback={feedbackMap[message.id]}
              isStreaming={
                status === "streaming" &&
                message.role === "assistant" &&
                index === messages.length - 1
              }
              key={message.id}
              message={message}
              onRegenerate={regenerate}
              onToggleFeedback={(isPositive) =>
                toggleFeedback(message.id, isPositive)
              }
            />
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <ChatInput
        autoFocus
        chatId={chatId}
        enableAttachments
        onSubmit={handleSubmit}
        status={status}
      />
    </div>
  )
}

interface MessageBubbleProps {
  message: UIMessage
  isStreaming?: boolean
  feedback?: boolean
  onRegenerate: () => void
  onToggleFeedback: (isPositive: boolean) => void
}

const MessageBubble = memo(function MessageBubble({
  message,
  isStreaming,
  feedback,
  onRegenerate,
  onToggleFeedback,
}: MessageBubbleProps) {
  const [isCopied, setIsCopied] = useState(false)
  const isUser = message.role === "user"

  const textContent = useMemo(
    () =>
      message.parts
        .filter(
          (part): part is { type: "text"; text: string } => part.type === "text"
        )
        .map((part) => part.text)
        .join("\n"),
    [message.parts]
  )

  const toolParts = useMemo(
    () => message.parts.filter(isToolPart),
    [message.parts]
  )

  const fileParts = useMemo(
    () =>
      message.parts.filter(
        (part): part is { type: "file"; url: string; mediaType: string } =>
          part.type === "file"
      ),
    [message.parts]
  )

  const reasoningParts = useMemo(
    () =>
      message.parts.filter(
        (part): part is { type: "reasoning"; text: string } =>
          part.type === "reasoning"
      ),
    [message.parts]
  )

  const handleCopy = async () => {
    await navigator.clipboard.writeText(textContent)
    setIsCopied(true)
    setTimeout(() => setIsCopied(false), 2000)
  }

  const hasThinkingContent = reasoningParts.length > 0 || toolParts.length > 0

  const getToolStepsLabel = () => {
    if (toolParts.length === 0) {
      return null
    }
    return toolParts.length === 1 ? "1 step" : `${toolParts.length} steps`
  }

  return (
    <Message from={message.role}>
      {hasThinkingContent && (
        <ChainOfThought defaultOpen={toolParts.length > 0}>
          <ChainOfThoughtHeader>
            {reasoningParts.length > 0 ? "Thinking" : null}
            {reasoningParts.length > 0 && toolParts.length > 0 ? " · " : null}
            {getToolStepsLabel()}
          </ChainOfThoughtHeader>
          <ChainOfThoughtContent>
            {reasoningParts.map((part, index) => (
              <div
                className="whitespace-pre-wrap text-muted-foreground text-sm"
                // biome-ignore lint/suspicious/noArrayIndexKey: reasoning parts have no unique id
                key={index}
              >
                {part.text}
              </div>
            ))}
            {toolParts.map((part) => (
              <ToolStep key={part.toolCallId} part={part} />
            ))}
          </ChainOfThoughtContent>
        </ChainOfThought>
      )}

      {fileParts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {fileParts
            .filter((part) => part.mediaType.startsWith("image/"))
            .map((part) => (
              <ChatImage alt="Attachment" key={part.url} src={part.url} />
            ))}
        </div>
      )}

      {textContent && (
        <MessageContent>
          {isUser ? (
            <span className="whitespace-pre-wrap">{textContent}</span>
          ) : (
            <MessageResponse>{textContent}</MessageResponse>
          )}
        </MessageContent>
      )}

      {!(isUser || isStreaming) && textContent && (
        <MessageActions className="opacity-0 transition-opacity group-hover:opacity-100">
          <MessageAction
            onClick={() => onToggleFeedback(true)}
            tooltip="Good response"
          >
            <ThumbsUpIcon
              className={cn("size-4", feedback === true && "fill-current")}
            />
          </MessageAction>
          <MessageAction
            onClick={() => onToggleFeedback(false)}
            tooltip="Bad response"
          >
            <ThumbsDownIcon
              className={cn("size-4", feedback === false && "fill-current")}
            />
          </MessageAction>
          <MessageAction onClick={handleCopy} tooltip="Copy">
            {isCopied ? (
              <CheckIcon className="size-4" />
            ) : (
              <CopyIcon className="size-4" />
            )}
          </MessageAction>
          <MessageAction onClick={onRegenerate} tooltip="Regenerate">
            <RefreshCwIcon className="size-4" />
          </MessageAction>
        </MessageActions>
      )}
    </Message>
  )
})

interface ToolStepProps {
  part: ToolPart
}

function ToolStep({ part }: ToolStepProps) {
  const toolName = part.type.replace("tool-", "")
  const isStreaming =
    part.state === "input-streaming" || part.state === "input-available"
  const hasError = part.state === "output-error"

  const getIcon = () => {
    if (isStreaming) {
      return LoaderIcon
    }
    if (hasError) {
      return AlertCircle
    }
    switch (toolName) {
      case "webSearch":
        return GlobeIcon
      case "webFetch":
        return GlobeIcon
      default:
        return WrenchIcon
    }
  }

  const getLabel = () => {
    const input = part.input as { query?: string; url?: string } | undefined
    switch (toolName) {
      case "webSearch":
        return input?.query ? `Searched for "${input.query}"` : "Web search"
      case "webFetch": {
        if (!input?.url) {
          return "Fetched page"
        }
        try {
          return `Fetched ${new URL(input.url).hostname}`
        } catch {
          return "Fetched page"
        }
      }
      default:
        return toolName
    }
  }

  const getStatus = (): "complete" | "active" | "pending" => {
    if (isStreaming) {
      return "active"
    }
    if (hasError) {
      return "pending"
    }
    return "complete"
  }

  return (
    <ChainOfThoughtStep
      icon={getIcon()}
      label={getLabel()}
      status={getStatus()}
    />
  )
}

interface ChatImageProps {
  src: string
  alt: string
}

function ChatImage({ src, alt }: ChatImageProps) {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  if (error) {
    return (
      <div className="flex h-32 w-48 items-center justify-center rounded-lg bg-muted">
        <ImageOff className="size-6 text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="relative max-h-64 max-w-full">
      {!loaded && <Skeleton className="absolute inset-0 rounded-lg" shimmer />}
      {/* biome-ignore lint/correctness/useImageSize: user-uploaded images have unknown dimensions */}
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: onLoad/onError needed for loading state */}
      <img
        alt={alt}
        className={cn(
          "max-h-64 max-w-full rounded-lg object-contain transition-opacity duration-200",
          loaded ? "opacity-100" : "opacity-0"
        )}
        onError={() => setError(true)}
        onLoad={() => setLoaded(true)}
        src={src}
      />
    </div>
  )
}

function ChatPending() {
  return (
    <div className="flex h-full flex-col">
      <div className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-4">
        <div className="ml-auto flex max-w-[95%] justify-end">
          <Skeleton className="h-11 w-32 rounded-lg bg-secondary/30" shimmer />
        </div>

        <div className="flex max-w-[95%] flex-col gap-2.5">
          <Skeleton className="h-4 w-[80%] rounded bg-muted/25" shimmer />
          <Skeleton className="h-4 w-[65%] rounded bg-muted/25" shimmer />
          <Skeleton className="h-4 w-[45%] rounded bg-muted/25" shimmer />
        </div>
      </div>

      <ChatInput
        autoFocus
        disabled
        enableAttachments
        onSubmit={() => undefined}
      />
    </div>
  )
}

function ChatError({ error, reset }: ErrorComponentProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-4">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-destructive-muted">
        <AlertCircle
          aria-hidden="true"
          className="size-8 text-destructive-muted-foreground"
        />
      </div>
      <div className="space-y-2 text-center">
        <h2 className="font-semibold text-xl">Failed to load chat</h2>
        <p className="max-w-sm text-muted-foreground text-sm">
          {error instanceof Error ? error.message : "An error occurred"}
        </p>
      </div>
      <div className="flex gap-3">
        <Button aria-label="Retry loading chat" onClick={reset}>
          Retry
        </Button>
        <Button asChild variant="outline">
          <Link aria-label="Go to home page" to="/">
            Go home
          </Link>
        </Button>
      </div>
    </div>
  )
}
