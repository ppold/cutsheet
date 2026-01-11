"use client"

import { useQuery } from "@tanstack/react-query"
import type { ChatStatus } from "ai"
import { ImageIcon, XIcon } from "lucide-react"
import { ContextUsage } from "#components/ai-elements/context-usage"
import {
  PromptInput,
  PromptInputButton,
  PromptInputTextarea,
  useOptionalPromptInputController,
  usePromptInputAttachments,
} from "#components/ai-elements/prompt-input"
import { ChatInputWrapper } from "#components/chat-input-wrapper"
import { ChatSubmitButton } from "#components/chat-submit-button"
import { cn } from "#lib/utils"
import {
  type ChatMessage,
  chatQueryOptions,
} from "#routes/_authenticated/-chat/chat.hooks"

interface ChatInputProps {
  onSubmit: (message: ChatMessage) => void
  chatId?: string
  status?: ChatStatus
  disabled?: boolean
  placeholder?: string
  autoFocus?: boolean
  enableAttachments?: boolean
}

export function ChatInput({
  onSubmit,
  chatId,
  status,
  disabled,
  placeholder = "Send a message...",
  autoFocus,
  enableAttachments = false,
}: ChatInputProps) {
  return (
    <div className="sticky bottom-0 shrink-0 bg-background/80 pt-4 pb-[max(1rem,var(--safe-area-inset-bottom))] backdrop-blur-sm">
      <div className="relative mx-auto w-full max-w-3xl px-4">
        <ChatInputWrapper>
          <PromptInput
            accept={enableAttachments ? "image/*" : undefined}
            className="flex-1"
            multiple={enableAttachments}
            onSubmit={onSubmit}
          >
            <ContextUsageConnected
              chatId={chatId}
              className="absolute -top-8 right-0"
            />
            {enableAttachments && <AttachmentsRow />}
            <PromptInputTextarea
              autoFocus={autoFocus}
              className="!min-h-[36px] !max-h-[220px] !text-[16px] !leading-tight"
              data-chat-input
              disabled={disabled}
              placeholder={placeholder}
            />
            <div
              className="flex w-full items-center justify-end gap-2 pt-1"
              data-align="block-end"
            >
              {enableAttachments && <AddImageButton className="mr-auto" />}
              <ChatSubmitButton status={status} />
            </div>
          </PromptInput>
        </ChatInputWrapper>
      </div>
    </div>
  )
}

function ContextUsageConnected({
  chatId,
  className,
}: {
  chatId?: string
  className?: string
}) {
  const controller = useOptionalPromptInputController()
  const { data } = useQuery({
    ...chatQueryOptions(chatId ?? ""),
    enabled: !!chatId,
  })

  if (!controller) {
    return null
  }

  const imageCount = controller.attachments.files.filter((f) =>
    f.mediaType?.startsWith("image/")
  ).length

  return (
    <ContextUsage
      actualInputTokens={data?.chat.lastInputTokens}
      className={className}
      pendingImageCount={imageCount}
      pendingText={controller.textInput.value}
    />
  )
}

function AddImageButton({ className }: { className?: string }) {
  const attachments = usePromptInputAttachments()

  return (
    <PromptInputButton
      aria-label="Add image"
      className={cn("rounded-lg", className)}
      onClick={() => attachments.openFileDialog()}
    >
      <ImageIcon className="size-4" />
    </PromptInputButton>
  )
}

function AttachmentsRow() {
  const attachments = usePromptInputAttachments()

  if (attachments.files.length === 0) {
    return null
  }

  return (
    <div
      className="flex w-full flex-wrap gap-2 self-start px-2 pt-2 pb-2"
      data-align="block-start"
    >
      {attachments.files.map((attachment) => (
        <AttachmentPreview data={attachment} key={attachment.id} />
      ))}
    </div>
  )
}

function AttachmentPreview({
  data,
}: {
  data: { id: string; url: string; mediaType: string; filename?: string }
}) {
  const attachments = usePromptInputAttachments()
  const isImage = data.mediaType?.startsWith("image/")

  return (
    <div className="group/attachment relative">
      {isImage ? (
        <img
          alt={data.filename || "attachment"}
          className="size-16 rounded-lg border border-border object-cover"
          height={64}
          src={data.url}
          width={64}
        />
      ) : (
        <div className="flex size-16 items-center justify-center rounded-lg border border-border bg-muted">
          <span className="truncate px-1 text-muted-foreground text-xs">
            {data.filename || "File"}
          </span>
        </div>
      )}
      <button
        aria-label="Remove attachment"
        className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground opacity-0 shadow-sm transition-opacity group-hover/attachment:opacity-100"
        onClick={() => attachments.remove(data.id)}
        type="button"
      >
        <XIcon className="size-3" />
      </button>
    </div>
  )
}
