import {
  type ChannelEvent,
  ChannelMessageSchema,
  type SyncStatus,
} from "@cutsheet/core/features/pubsub/pubsub.schema"
import { useQueryClient } from "@tanstack/react-query"
import PartySocket from "partysocket"
import { useEffect, useRef } from "react"
import { orpc } from "#lib/api-client"
import { useAuthSession } from "#lib/auth-client"
import { channelLogger } from "#lib/client-logger"

const STORAGE_KEYS = {
  visitorId: "channel-visitor-id",
  lastSeq: (userId: string) => `channel-last-seq:${userId}`,
} as const

function getOrCreateVisitorId(): string {
  let id = sessionStorage.getItem(STORAGE_KEYS.visitorId)
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem(STORAGE_KEYS.visitorId, id)
  }
  return id
}

function getLastSeq(userId: string): number {
  const stored = sessionStorage.getItem(STORAGE_KEYS.lastSeq(userId))
  return stored ? Number.parseInt(stored, 10) : -1
}

function setLastSeq(userId: string, seq: number): void {
  sessionStorage.setItem(STORAGE_KEYS.lastSeq(userId), String(seq))
}

export function useChannel(): void {
  const queryClient = useQueryClient()
  const { user } = useAuthSession()
  const lastSeqRef = useRef(-1)

  const userId = user?.id

  useEffect(() => {
    if (typeof window === "undefined" || !userId) {
      return
    }

    const handleEvent = (event: ChannelEvent) => {
      lastSeqRef.current = event.seq
      if (userId) {
        setLastSeq(userId, event.seq)
      }

      switch (event.type) {
        case "chat.title_updated":
          queryClient.setQueriesData<{
            items: Array<{ id: string; title: string | null }>
          }>({ queryKey: orpc.chat.list.key() }, (old) => {
            if (!old) {
              return old
            }
            return {
              ...old,
              items: old.items.map((chat) =>
                chat.id === event.data.chatId
                  ? { ...chat, title: event.data.title }
                  : chat
              ),
            }
          })

          queryClient.setQueriesData<{
            chat: { title: string | null; [key: string]: unknown }
          }>(
            {
              queryKey: orpc.chat.get.key({
                input: { chatId: event.data.chatId },
              }),
            },
            (old) =>
              old
                ? { ...old, chat: { ...old.chat, title: event.data.title } }
                : old
          )
          break
        case "chat.usage_updated":
          queryClient.setQueriesData<{
            chat: { lastInputTokens: number | null; [key: string]: unknown }
          }>(
            {
              queryKey: orpc.chat.get.key({
                input: { chatId: event.data.chatId },
              }),
            },
            (old) =>
              old
                ? {
                    ...old,
                    chat: {
                      ...old.chat,
                      lastInputTokens: event.data.inputTokens,
                    },
                  }
                : old
          )
          break
        default: {
          const _exhaustive: never = event
          console.warn("Unhandled event type:", _exhaustive)
        }
      }
    }

    const handleSyncStatus = (syncStatus: SyncStatus) => {
      const clientLastSeq = lastSeqRef.current

      if (clientLastSeq >= 0 && clientLastSeq < syncStatus.oldestSeq) {
        channelLogger.info(
          `Gap detected: client at seq ${clientLastSeq}, oldest available is ${syncStatus.oldestSeq}. Refetching.`
        )
        queryClient.invalidateQueries()
        lastSeqRef.current = syncStatus.currentSeq
        if (userId) {
          setLastSeq(userId, syncStatus.currentSeq)
        }
      }
    }

    const handleMessage = (messageEvent: MessageEvent) => {
      if (messageEvent.data === "pong") {
        return
      }

      try {
        const parsed = ChannelMessageSchema.parse(JSON.parse(messageEvent.data))

        if (parsed.type === "sync_status") {
          handleSyncStatus(parsed)
        } else {
          handleEvent(parsed)
        }
      } catch (error) {
        channelLogger.warn("Failed to parse message:", error)
      }
    }

    const visitorId = getOrCreateVisitorId()
    const lastSeq = getLastSeq(userId)
    lastSeqRef.current = lastSeq

    const socket = new PartySocket({
      host: window.location.host,
      party: "user-channel",
      room: userId,
      prefix: "pubsub",
      query: { visitorId, lastSeq: String(lastSeq) },
    })

    socket.addEventListener("message", handleMessage)

    return () => {
      socket.close()
    }
  }, [queryClient, userId])
}
