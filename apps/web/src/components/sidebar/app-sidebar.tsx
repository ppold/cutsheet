import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { Link, useNavigate, useParams } from "@tanstack/react-router"
import {
  AlertTriangle,
  ChevronsUpDown,
  Loader2,
  LogOut,
  Plus,
  Search,
  Settings,
  X,
} from "lucide-react"
import { Suspense, useMemo, useRef, useState } from "react"
import { ErrorBoundary } from "#components/error-boundary"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#components/ui/dropdown-menu"
import { EmptyState } from "#components/ui/empty-state"
import { Input } from "#components/ui/input"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "#components/ui/sidebar"
import { UserAvatar } from "#components/ui/user-avatar"
import { useAnnounce } from "#lib/announcer"
import { chatsQueryOptions } from "#lib/api-client"
import {
  authClient,
  SESSION_QUERY_KEY,
  type SessionUser,
} from "#lib/auth-client"
import {
  formatTooltipWithShortcut,
  getAriaKeyShortcut,
  SHORTCUTS_BY_ID,
} from "#lib/keyboard"
import { cn } from "#lib/utils"
import { useNewChat } from "#routes/_authenticated/-chat/chat.hooks"
import { SidebarChatList } from "./sidebar-chat-list"
import { DEFAULT_CHAT_TITLE } from "./sidebar-types"

interface AppSidebarProps {
  now: Date
  user: SessionUser
}

export function AppSidebar({ now, user }: AppSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const searchInputRef = useRef<HTMLInputElement>(null)
  const { startNewChat } = useNewChat()
  const { setOpenMobile } = useSidebar()
  const announce = useAnnounce()
  const params = useParams({ strict: false })
  const currentChatId = params.id

  const handleNewChat = () => {
    setOpenMobile(false)
    startNewChat()
    announce("New chat created")
  }

  return (
    <Sidebar id="sidebar">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              aria-keyshortcuts={getAriaKeyShortcut(
                SHORTCUTS_BY_ID["new-chat"].keys
              )}
              className="h-10 gap-2"
              onClick={handleNewChat}
              tooltip={formatTooltipWithShortcut(
                SHORTCUTS_BY_ID["new-chat"].description,
                SHORTCUTS_BY_ID["new-chat"].keys
              )}
            >
              <Plus className="size-4" />
              <span>New chat</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-2">
          <section aria-label="Search chats">
            <div className="relative">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search chats"
                autoComplete="off"
                className={cn(
                  "h-9 bg-sidebar-accent/50 pl-9 text-sm",
                  searchQuery && "pr-9"
                )}
                data-search-input
                id="chat-search"
                name="search"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                ref={searchInputRef}
                type="text"
                value={searchQuery}
              />
            </div>
            {searchQuery && (
              <button
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setSearchQuery("")
                  searchInputRef.current?.focus()
                }}
                type="button"
              >
                <X className="size-4" />
              </button>
            )}
          </section>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Recents</SidebarGroupLabel>
          <section aria-label="Recent chats">
            <ErrorBoundary
              fallback={
                <EmptyState
                  description="Try refreshing the page"
                  icon={AlertTriangle}
                  title="Failed to load chats"
                />
              }
            >
              <Suspense
                fallback={
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                }
              >
                <SidebarChatsSection
                  currentChatId={currentChatId}
                  now={now}
                  searchQuery={searchQuery}
                />
              </Suspense>
            </ErrorBoundary>
          </section>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarUserMenu user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}

interface SidebarChatsSectionProps {
  searchQuery: string
  currentChatId: string | undefined
  now: Date
}

function SidebarChatsSection({
  searchQuery,
  currentChatId,
  now,
}: SidebarChatsSectionProps) {
  const { data } = useSuspenseQuery(chatsQueryOptions)
  const chats = data.items

  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) {
      return chats
    }
    const query = searchQuery.toLowerCase()
    return chats.filter((chat) =>
      (chat.title ?? DEFAULT_CHAT_TITLE).toLowerCase().includes(query)
    )
  }, [chats, searchQuery])

  return (
    <SidebarChatList
      chats={filteredChats}
      currentChatId={currentChatId}
      now={now}
      searchQuery={searchQuery}
    />
  )
}

interface SidebarUserMenuProps {
  user: SessionUser
}

function SidebarUserMenu({ user }: SidebarUserMenuProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { setOpenMobile } = useSidebar()

  const handleSignOut = async () => {
    await authClient.signOut()
    await queryClient.resetQueries({ queryKey: SESSION_QUERY_KEY })
    navigate({ to: "/" })
  }

  const handleSettingsClick = () => {
    setOpenMobile(false)
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              aria-label="User menu"
              className="h-12 data-[state=open]:bg-sidebar-accent"
              size="lg"
            >
              <UserAvatar
                avatarHash={user.avatarHash ?? null}
                avatarOrigin={user.avatarOrigin ?? null}
                avatarPlaceholder={user.avatarPlaceholder ?? null}
                className="size-8"
                name={user.name}
                oauthImage={user.image ?? null}
                size="sm"
                userId={user.id}
              />
              <div className="flex min-w-0 flex-1 flex-col items-start text-left text-sm leading-tight">
                <span className="w-full truncate font-medium">{user.name}</span>
                <span className="w-full truncate text-muted-foreground text-xs">
                  {user.email}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56"
            side="top"
            sideOffset={4}
          >
            <DropdownMenuLabel className="font-normal">
              <div className="flex min-w-0 flex-col space-y-1">
                <p className="truncate font-medium text-sm leading-none">
                  {user.name}
                </p>
                <p className="truncate text-muted-foreground text-xs leading-none">
                  {user.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild onClick={handleSettingsClick}>
              <Link search={{ tab: "profile" }} to="/settings">
                <Settings className="mr-2 size-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-muted-foreground focus:text-destructive"
              onClick={handleSignOut}
            >
              <LogOut className="mr-2 size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
