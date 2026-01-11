import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { useDrag } from "@use-gesture/react"
import {
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Star,
  Trash2,
} from "lucide-react"
import { motion, useMotionValue, useSpring } from "motion/react"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "#components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#components/ui/dropdown-menu"
import { Input } from "#components/ui/input"
import { useSidebar } from "#components/ui/sidebar"
import { client, orpc } from "#lib/api-client"
import { cn } from "#lib/utils"
import type { ChatItem, ChatListResponse } from "./sidebar-types"

const DEFAULT_CHAT_TITLE = "New chat"
const SWIPE_THRESHOLD = 80
const SWIPE_MAX = 120

interface SidebarChatItemProps {
  chat: ChatItem
  isActive: boolean
  showSwipeHint?: boolean
  onSwipeHintComplete?: () => void
}

export function SidebarChatItem({
  chat,
  isActive,
  showSwipeHint,
  onSwipeHintComplete,
}: SidebarChatItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(chat.title ?? "")
  const [isPendingDelete, setIsPendingDelete] = useState(false)
  const pendingDeleteRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { setOpenMobile } = useSidebar()

  const x = useMotionValue(0)
  const springX = useSpring(x, { stiffness: 400, damping: 30 })

  const updateMutation = useMutation({
    mutationFn: (title: string) =>
      client.chat.update({ chatId: chat.id, title }),
    onMutate: async (newTitle) => {
      await queryClient.cancelQueries({ queryKey: orpc.chat.list.key() })
      const previous = queryClient.getQueryData(orpc.chat.list.key())
      queryClient.setQueryData(
        orpc.chat.list.key(),
        (old: ChatListResponse | undefined) =>
          old && {
            ...old,
            items: old.items.map((c) =>
              c.id === chat.id ? { ...c, title: newTitle } : c
            ),
          }
      )
      setIsEditing(false)
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(orpc.chat.list.key(), context.previous)
      }
      toast.error("Failed to rename chat")
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: orpc.chat.list.key() })
    },
  })

  const starMutation = useMutation({
    mutationFn: () => client.chat.toggleStar({ chatId: chat.id }),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: orpc.chat.list.key() })
      const previous = queryClient.getQueryData(orpc.chat.list.key())
      queryClient.setQueryData(
        orpc.chat.list.key(),
        (old: ChatListResponse | undefined) =>
          old && {
            ...old,
            items: old.items.map((c) =>
              c.id === chat.id ? { ...c, isStarred: !c.isStarred } : c
            ),
          }
      )
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(orpc.chat.list.key(), context.previous)
      }
      toast.error("Failed to update chat")
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: orpc.chat.list.key() })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => client.chat.remove({ chatId: chat.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orpc.chat.list.key() })
      toast.success("Chat deleted")
    },
  })

  const handleDeleteWithUndo = () => {
    setIsPendingDelete(true)

    if (isActive) {
      navigate({ to: "/chat/new" })
    }

    const toastId = toast("Deleting chat...", {
      action: {
        label: "Undo",
        onClick: () => {
          if (pendingDeleteRef.current) {
            clearTimeout(pendingDeleteRef.current)
            pendingDeleteRef.current = null
          }
          setIsPendingDelete(false)
        },
      },
      duration: 5000,
    })

    pendingDeleteRef.current = setTimeout(() => {
      toast.dismiss(toastId)
      deleteMutation.mutate()
      pendingDeleteRef.current = null
    }, 5000)
  }

  useDrag(
    ({ down, movement: [mx], velocity: [vx], direction: [dx] }) => {
      if (down) {
        const clampedX = Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, mx))
        x.set(clampedX)
      } else {
        const shouldTrigger = vx > 0.5 || Math.abs(mx) > SWIPE_THRESHOLD

        if (shouldTrigger && dx < 0) {
          x.set(-SWIPE_MAX * 2)
          handleDeleteWithUndo()
        } else if (shouldTrigger && dx > 0) {
          starMutation.mutate()
          x.set(0)
        } else {
          x.set(0)
        }
      }
    },
    {
      target: containerRef,
      axis: "x",
      filterTaps: true,
      pointer: { touch: true },
      from: () => [x.get(), 0],
    }
  )

  const handleSaveEdit = () => {
    const trimmed = editTitle.trim()
    if (trimmed && trimmed !== chat.title) {
      updateMutation.mutate(trimmed)
    } else {
      setIsEditing(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      handleSaveEdit()
    } else if (e.key === "Escape") {
      setIsEditing(false)
      setEditTitle(chat.title ?? "")
    }
  }

  if (isPendingDelete) {
    return null
  }

  if (isEditing) {
    return (
      <div className="flex items-center gap-1 px-2">
        <Input
          autoFocus
          className="h-8 flex-1 text-sm"
          disabled={updateMutation.isPending}
          onBlur={handleSaveEdit}
          onChange={(e) => setEditTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          value={editTitle}
        />
      </div>
    )
  }

  return (
    <div className="group/item relative overflow-hidden rounded-md">
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 flex w-20 items-center justify-center bg-star md:hidden"
      >
        <Star className="size-5 text-star-foreground" />
      </div>

      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 flex w-20 items-center justify-center bg-destructive md:hidden"
      >
        <Trash2 className="size-5 text-destructive-foreground" />
      </div>

      <motion.div
        className={cn(
          "relative touch-pan-y bg-sidebar",
          showSwipeHint && "animate-swipe-hint"
        )}
        onAnimationEnd={onSwipeHintComplete}
        ref={containerRef}
        style={{ x: springX }}
      >
        <Link
          className={cn(
            "flex items-center gap-2 rounded-md px-3 py-3 text-sm transition-colors md:px-2 md:py-2",
            "hover:bg-sidebar-accent active:bg-sidebar-accent",
            isActive ? "bg-sidebar-accent font-medium" : ""
          )}
          onClick={() => setOpenMobile(false)}
          params={{ id: chat.id }}
          to="/chat/$id"
        >
          <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
          <span className="flex-1 truncate">
            {chat.title ?? DEFAULT_CHAT_TITLE}
          </span>
        </Link>

        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-r from-transparent to-sidebar transition-opacity",
            "group-hover/item:to-sidebar-accent",
            "group-has-[[data-state=open]]/item:to-sidebar-accent",
            isActive
              ? "to-sidebar-accent opacity-100"
              : "opacity-0 group-hover/item:opacity-100 group-has-[[data-state=open]]/item:opacity-100"
          )}
        />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              className={cn(
                "absolute top-1/2 right-1 size-9 -translate-y-1/2 transition-opacity md:size-7",
                isActive ? "opacity-100" : "hidden md:block",
                "md:opacity-0 md:group-hover/item:opacity-100",
                "data-[state=open]:opacity-100"
              )}
              size="icon"
              variant="ghost"
            >
              <MoreHorizontal className="size-5 md:size-4" />
              <span className="sr-only">Chat options</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="right">
            <DropdownMenuItem
              onClick={() => {
                setEditTitle(chat.title ?? "")
                setIsEditing(true)
              }}
            >
              <Pencil className="mr-2 size-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={starMutation.isPending}
              onClick={() => starMutation.mutate()}
            >
              <Star
                className={cn(
                  "mr-2 size-4",
                  chat.isStarred && "fill-current text-star"
                )}
              />
              {chat.isStarred ? "Unstar" : "Star"}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              disabled={deleteMutation.isPending}
              onClick={handleDeleteWithUndo}
            >
              <Trash2 className="mr-2 size-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </motion.div>
    </div>
  )
}
