import { useRouteContext } from "@tanstack/react-router"
import { MessageSquare, Search } from "lucide-react"
import { useMemo } from "react"
import { EmptyState } from "#components/ui/empty-state"
import { useSwipeHint } from "#hooks/use-swipe-hint"
import {
  groupByTime,
  TIME_GROUP_LABELS,
  TIME_GROUP_ORDER,
} from "#lib/time-groups"
import { SidebarChatItem } from "./sidebar-chat-item"
import type { ChatItem } from "./sidebar-types"

interface SidebarChatListProps {
  chats: ChatItem[]
  searchQuery: string
  currentChatId: string | undefined
  now: Date
}

export function SidebarChatList({
  chats,
  searchQuery,
  currentChatId,
  now,
}: SidebarChatListProps) {
  const { timezone } = useRouteContext({ from: "__root__" })
  const { shouldShowHint, dismissHint } = useSwipeHint()

  const starredChats = useMemo(
    () => chats.filter((chat) => chat.isStarred),
    [chats]
  )

  const unstarredChats = useMemo(
    () => chats.filter((chat) => !chat.isStarred),
    [chats]
  )

  const groupedChats = useMemo(
    () => groupByTime(unstarredChats, timezone, now),
    [unstarredChats, timezone, now]
  )

  const firstChatId = useMemo(() => {
    if (starredChats.length > 0) {
      return starredChats[0]?.id
    }
    for (const group of TIME_GROUP_ORDER) {
      const groupChats = groupedChats.get(group)
      if (groupChats?.length) {
        return groupChats[0]?.id
      }
    }
    return undefined
  }, [starredChats, groupedChats])

  if (chats.length === 0) {
    if (searchQuery) {
      return <EmptyState icon={Search} title="No chats found" />
    }
    return (
      <EmptyState
        description="Start a new chat to begin"
        icon={MessageSquare}
        title="No conversations"
      />
    )
  }

  return (
    <div className="space-y-4">
      {starredChats.length > 0 && (
        <div>
          <h3
            className="mb-2 px-2 font-medium text-muted-foreground text-xs"
            suppressHydrationWarning
          >
            Starred
          </h3>
          <div className="space-y-1">
            {starredChats.map((chat) => (
              <SidebarChatItem
                chat={chat}
                isActive={chat.id === currentChatId}
                key={chat.id}
                onSwipeHintComplete={
                  shouldShowHint && chat.id === firstChatId
                    ? dismissHint
                    : undefined
                }
                showSwipeHint={shouldShowHint && chat.id === firstChatId}
              />
            ))}
          </div>
        </div>
      )}
      {TIME_GROUP_ORDER.map((group) => {
        const groupChats = groupedChats.get(group)
        if (!groupChats?.length) {
          return null
        }

        return (
          <div key={group}>
            <h3
              className="mb-2 px-2 font-medium text-muted-foreground text-xs"
              suppressHydrationWarning
            >
              {TIME_GROUP_LABELS[group]}
            </h3>
            <div className="space-y-1">
              {groupChats.map((chat) => (
                <SidebarChatItem
                  chat={chat}
                  isActive={chat.id === currentChatId}
                  key={chat.id}
                  onSwipeHintComplete={
                    shouldShowHint && chat.id === firstChatId
                      ? dismissHint
                      : undefined
                  }
                  showSwipeHint={shouldShowHint && chat.id === firstChatId}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
