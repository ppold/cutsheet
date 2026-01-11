import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import {
  Keyboard,
  MessageSquare,
  Moon,
  PanelLeft,
  Plus,
  Search,
  Settings,
  Sun,
} from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "#components/ui/command"
import { useAnnounce } from "#lib/announcer"
import { chatsQueryOptions } from "#lib/api-client"
import { getShortcutDisplay } from "#lib/keyboard"
import { toggleThemeWithKeyboard, useTheme } from "#lib/theme"

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNewChat: () => void
  onToggleShortcutsDialog?: () => void
  onSearchChats?: (onResult?: (success: boolean) => void) => void
  onToggleSidebar?: () => void
}

export function CommandPalette({
  open,
  onOpenChange,
  onNewChat,
  onToggleShortcutsDialog,
  onSearchChats,
  onToggleSidebar,
}: CommandPaletteProps) {
  const navigate = useNavigate()
  const { resolvedTheme, setTheme } = useTheme()
  const announce = useAnnounce()
  const [search, setSearch] = useState("")

  const { data: chatsData } = useQuery({
    ...chatsQueryOptions,
    enabled: open,
  })

  const recentChats = chatsData?.items.slice(0, 5) ?? []

  useEffect(() => {
    if (!open) {
      setSearch("")
    }
  }, [open])

  const runCommand = useCallback(
    (command: () => void, message?: string) => {
      onOpenChange(false)
      command()
      if (message) {
        announce(message)
      }
    },
    [onOpenChange, announce]
  )

  return (
    <CommandDialog
      description="Search for commands, navigation, or recent chats"
      onOpenChange={onOpenChange}
      open={open}
      showCloseButton={false}
      title="Command Palette"
    >
      <CommandInput
        onValueChange={setSearch}
        placeholder="Type a command or search..."
        value={search}
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        <CommandGroup heading="Actions">
          <CommandItem
            onSelect={() => runCommand(onNewChat, "New chat created")}
          >
            <Plus />
            <span>New chat</span>
            <CommandShortcut>{getShortcutDisplay("new-chat")}</CommandShortcut>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runCommand(
                () => {
                  toggleThemeWithKeyboard(resolvedTheme, setTheme)
                },
                `Theme changed to ${resolvedTheme === "dark" ? "light" : "dark"}`
              )
            }
          >
            {resolvedTheme === "dark" ? <Sun /> : <Moon />}
            <span>Toggle theme</span>
            <CommandShortcut>
              {getShortcutDisplay("toggle-theme")}
            </CommandShortcut>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runCommand(() => onToggleSidebar?.(), "Sidebar toggled")
            }
          >
            <PanelLeft />
            <span>Toggle sidebar</span>
            <CommandShortcut>
              {getShortcutDisplay("toggle-sidebar")}
            </CommandShortcut>
          </CommandItem>
        </CommandGroup>

        <CommandGroup heading="Navigation">
          <CommandItem
            onSelect={() =>
              runCommand(
                () => navigate({ to: "/chat/new" }),
                "Navigated to home"
              )
            }
          >
            <MessageSquare />
            <span>Go to home</span>
            <CommandShortcut>{getShortcutDisplay("go-home")}</CommandShortcut>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runCommand(
                () => navigate({ to: "/settings", search: { tab: "profile" } }),
                "Navigated to settings"
              )
            }
          >
            <Settings />
            <span>Go to settings</span>
            <CommandShortcut>
              {getShortcutDisplay("go-settings")}
            </CommandShortcut>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false)
              setTimeout(() => {
                onSearchChats?.((success) => {
                  announce(
                    success ? "Search chats focused" : "Could not focus search"
                  )
                })
              }, 100)
            }}
          >
            <Search />
            <span>Search chats</span>
            <CommandShortcut>
              {getShortcutDisplay("search-chats")}
            </CommandShortcut>
          </CommandItem>
        </CommandGroup>

        {recentChats.length > 0 && (
          <CommandGroup heading="Recent Chats">
            {recentChats.map((chat) => (
              <CommandItem
                key={chat.id}
                onSelect={() =>
                  runCommand(
                    () =>
                      navigate({ to: "/chat/$id", params: { id: chat.id } }),
                    `Opened ${chat.title || "chat"}`
                  )
                }
              >
                <MessageSquare />
                <span className="truncate">{chat.title || "New chat"}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandGroup heading="Help">
          <CommandItem
            onSelect={() =>
              runCommand(
                () => onToggleShortcutsDialog?.(),
                "Keyboard shortcuts dialog opened"
              )
            }
          >
            <Keyboard />
            <span>Keyboard shortcuts</span>
            <CommandShortcut>
              {getShortcutDisplay("show-shortcuts")}
            </CommandShortcut>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
