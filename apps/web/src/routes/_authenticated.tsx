import {
  createFileRoute,
  isMatch,
  Outlet,
  redirect,
  useMatches,
} from "@tanstack/react-router"
import { Keyboard, Moon, Sun } from "lucide-react"
import { useRef, useState } from "react"
import { CommandPalette } from "#components/command-palette"
import { KeyboardShortcutsDialog } from "#components/keyboard-shortcuts-dialog"
import { AppSidebar } from "#components/sidebar/app-sidebar"
import { Button } from "#components/ui/button"
import { Separator } from "#components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "#components/ui/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/ui/tooltip"
import { useAppShortcuts } from "#hooks/use-app-shortcuts"
import { useChannel } from "#hooks/use-channel"
import { chatsQueryOptions } from "#lib/api-client"
import type { Session } from "#lib/auth-client"
import { useSession } from "#lib/auth-client"
import { openSidebarAndFocusSearch } from "#lib/dom-focus"
import {
  formatTooltipWithShortcut,
  getAriaKeyShortcut,
  SHORTCUTS_BY_ID,
} from "#lib/keyboard"
import {
  toggleThemeWithKeyboard,
  toggleThemeWithTransition,
  useTheme,
} from "#lib/theme"
import { useNewChat } from "./_authenticated/-chat/chat.hooks"

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: ({ context, location }) => {
    const session = context.session as Session | null

    if (!session?.user) {
      throw redirect({
        to: "/auth/sign-in",
        search: { redirect: location.href },
      })
    }

    context.queryClient.prefetchQuery(chatsQueryOptions)

    return { session, user: session.user }
  },
  component: AuthenticatedLayout,
})

function AuthenticatedLayout() {
  const { sidebarOpen } = Route.useRouteContext()
  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <AuthenticatedLayoutInner />
    </SidebarProvider>
  )
}

function AuthenticatedLayoutInner() {
  const { data: session } = useSession()
  const user = session?.user
  const { startNewChat } = useNewChat()
  const { resolvedTheme, setTheme } = useTheme()
  const { setOpen, toggleSidebar } = useSidebar()
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const shortcutsOpenRef = useRef(false)
  shortcutsOpenRef.current = shortcutsOpen
  const matches = useMatches()
  useChannel()

  const toggleShortcutsDialog = () => {
    setCommandPaletteOpen(false)
    const newState = !shortcutsOpenRef.current
    shortcutsOpenRef.current = newState
    setShortcutsOpen(newState)
    return newState
  }

  const toggleCommandPalette = () => {
    setShortcutsOpen(false)
    setCommandPaletteOpen((open) => !open)
  }

  const focusSearchChats = (onResult?: (success: boolean) => void) =>
    openSidebarAndFocusSearch(() => setOpen(true), onResult)

  const toggleTheme = () => {
    const newTheme = resolvedTheme === "light" ? "dark" : "light"
    toggleThemeWithKeyboard(resolvedTheme, setTheme)
    return newTheme as "light" | "dark"
  }

  useAppShortcuts({
    onNewChat: startNewChat,
    onToggleCommandPalette: toggleCommandPalette,
    onToggleShortcutsDialog: toggleShortcutsDialog,
    onOpenSidebar: () => setOpen(true),
    onToggleSidebar: toggleSidebar,
    onToggleTheme: toggleTheme,
  })

  const now = new Date()

  const lastMatch = matches.at(-1)
  const isOnChatPage =
    lastMatch?.routeId === "/_authenticated/chat/$id" ||
    lastMatch?.routeId === "/_authenticated/chat/new"

  const crumb =
    lastMatch && isMatch(lastMatch, "loaderData.crumb")
      ? (lastMatch.loaderData?.crumb ?? null)
      : null

  if (!user) {
    return null
  }

  return (
    <>
      <AppSidebar now={now} user={user} />
      <SidebarInset>
        <header
          className="sticky top-0 z-10 flex h-12 shrink-0 items-center justify-between border-b bg-background px-4"
          id="header"
        >
          <nav aria-label="Breadcrumb" className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <SidebarTrigger
                  aria-keyshortcuts={getAriaKeyShortcut(
                    SHORTCUTS_BY_ID["toggle-sidebar"].keys
                  )}
                  className="-ml-1 size-8"
                />
              </TooltipTrigger>
              <TooltipContent>
                {formatTooltipWithShortcut(
                  SHORTCUTS_BY_ID["toggle-sidebar"].description,
                  SHORTCUTS_BY_ID["toggle-sidebar"].keys
                )}
              </TooltipContent>
            </Tooltip>
            {crumb && (
              <>
                <Separator className="h-4" orientation="vertical" />
                <span className="font-medium text-sm">{crumb}</span>
              </>
            )}
          </nav>
          <nav aria-label="Toolbar" className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-keyshortcuts={getAriaKeyShortcut(
                    SHORTCUTS_BY_ID["show-shortcuts"].keys
                  )}
                  className="hidden size-8 md:inline-flex"
                  onClick={toggleShortcutsDialog}
                  size="icon"
                  variant="ghost"
                >
                  <Keyboard className="size-4" />
                  <span className="sr-only">Keyboard shortcuts</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {formatTooltipWithShortcut(
                  SHORTCUTS_BY_ID["show-shortcuts"].description,
                  SHORTCUTS_BY_ID["show-shortcuts"].keys
                )}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  aria-keyshortcuts={getAriaKeyShortcut(
                    SHORTCUTS_BY_ID["toggle-theme"].keys
                  )}
                  className="size-8"
                  data-theme-toggle
                  onClick={(e) =>
                    toggleThemeWithTransition(e, resolvedTheme, setTheme)
                  }
                  size="icon"
                  variant="ghost"
                >
                  <Sun className="hidden size-4 dark:block" />
                  <Moon className="block size-4 dark:hidden" />
                  <span className="sr-only">Toggle theme</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {formatTooltipWithShortcut(
                  SHORTCUTS_BY_ID["toggle-theme"].description,
                  SHORTCUTS_BY_ID["toggle-theme"].keys
                )}
              </TooltipContent>
            </Tooltip>
          </nav>
        </header>
        <div
          className="min-h-0 flex-1 overflow-hidden"
          id="content-area"
          tabIndex={-1}
        >
          <Outlet />
        </div>
      </SidebarInset>
      <KeyboardShortcutsDialog
        context={isOnChatPage ? "chat" : null}
        onOpenChange={setShortcutsOpen}
        open={shortcutsOpen}
      />
      <CommandPalette
        onNewChat={startNewChat}
        onOpenChange={setCommandPaletteOpen}
        onSearchChats={focusSearchChats}
        onToggleShortcutsDialog={toggleShortcutsDialog}
        onToggleSidebar={toggleSidebar}
        open={commandPaletteOpen}
      />
    </>
  )
}
