import { generateMessageId } from "@cutsheet/core/features/message/message.schema"
import { useAgentChat } from "@cloudflare/ai-chat/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { useAgent } from "agents/react"
import { useEffect, useMemo, useState } from "react"
import { orpc } from "#lib/api-client"
import { useAuthSession } from "#lib/auth-client"
import { setPendingFirstMessage } from "#lib/pending-message"

export const chatQueryOptions = (chatId: string) =>
  orpc.chat.get.queryOptions({
    input: { chatId },
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnWindowFocus: false,
  })

interface UseChatOptions {
  chatId: string
  systemPrompt?: string | null
}

export function useChat({ chatId, systemPrompt }: UseChatOptions) {
  const [isConnected, setIsConnected] = useState(false)

  const query = useMemo(
    () => ({
      chatId,
      systemPrompt: systemPrompt ?? null,
    }),
    [chatId, systemPrompt]
  )

  const agent = useAgent({
    agent: "chat-agent",
    name: chatId,
    query,
  })

  useEffect(() => {
    const handleOpen = () => setIsConnected(true)
    const handleClose = () => setIsConnected(false)

    if (agent.readyState === WebSocket.OPEN) {
      setIsConnected(true)
    }

    agent.addEventListener("open", handleOpen)
    agent.addEventListener("close", handleClose)

    return () => {
      agent.removeEventListener("open", handleOpen)
      agent.removeEventListener("close", handleClose)
    }
  }, [agent])

  const chat = useAgentChat({
    agent,
    getInitialMessages: typeof window === "undefined" ? null : undefined,
  })

  const sendMessage = (message: ChatMessage) => {
    if (isEmptyMessage(message)) {
      return
    }

    const parts: (
      | { type: "text"; text: string }
      | { type: "file"; url: string; mediaType: string }
    )[] = []

    for (const file of message.files) {
      if (file.url && file.mediaType) {
        parts.push({
          type: "file",
          url: file.url,
          mediaType: file.mediaType,
        })
      }
    }

    if (message.text.trim()) {
      parts.push({ type: "text", text: message.text.trim() })
    }

    chat.sendMessage({
      id: generateMessageId(),
      role: "user",
      parts,
    })
  }

  return {
    messages: chat.messages,
    sendMessage,
    status: chat.status,
    stop: chat.stop,
    regenerate: chat.regenerate,
    setMessages: chat.setMessages,
    clearHistory: chat.clearHistory,
    isReady: isConnected,
  }
}

export function useNewChat() {
  const navigate = useNavigate()
  return { startNewChat: () => navigate({ to: "/chat/new" }) }
}

export interface ChatMessage {
  text: string
  files: { type: "file"; url: string; mediaType: string }[]
}

function isEmptyMessage(message: ChatMessage): boolean {
  return !message.text.trim() && message.files.length === 0
}

export function useCreateChat() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuthSession()

  const { mutate: createChat, isPending } = useMutation(
    orpc.chat.create.mutationOptions({
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: orpc.chat.list.key() })
        navigate({
          to: "/chat/$id",
          params: { id: data.id },
        })
      },
      networkMode: "offlineFirst",
      onMutate: async () => {
        await queryClient.cancelQueries({ queryKey: orpc.chat.list.key() })
        const previousChats = queryClient.getQueryData(orpc.chat.list.key())

        const optimisticChat = {
          id: `temp-${Date.now()}`,
          title: "New Chat",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          userId: user?.id ?? "",
        }

        queryClient.setQueryData(
          orpc.chat.list.key(),
          (old: { items: unknown[] } | undefined) =>
            old
              ? { items: [optimisticChat, ...old.items] }
              : { items: [optimisticChat] }
        )

        return { previousChats }
      },
      onError: (_err, _variables, context) => {
        if (context?.previousChats) {
          queryClient.setQueryData(orpc.chat.list.key(), context.previousChats)
        }
      },
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: orpc.chat.list.key() })
      },
    })
  )

  const sendMessage = (message: ChatMessage) => {
    if (isEmptyMessage(message)) {
      return
    }
    setPendingFirstMessage({
      text: message.text.trim(),
      files: message.files,
    })
    createChat({})
  }

  return {
    sendMessage,
    isPending,
  }
}
