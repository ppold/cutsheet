import { createIsomorphicFn } from "@tanstack/react-start"
import { getRequestHeaders } from "@tanstack/react-start/server"

const MAC_REGEX = /Mac|iPod|iPhone|iPad/

const isMac = createIsomorphicFn()
  .client(() => MAC_REGEX.test(navigator.userAgent))
  .server(() => {
    const headers = getRequestHeaders()
    const ua = headers.get("user-agent") ?? ""
    return MAC_REGEX.test(ua)
  })

const SHIFT_KEY = "⇧"

function getKeyDisplay(key: string): string {
  const lowerKey = key.toLowerCase()
  if (lowerKey === "mod") {
    return isMac() ? "⌘" : "Ctrl"
  }
  if (lowerKey === "shift") {
    return SHIFT_KEY
  }
  if (lowerKey === "/" || lowerKey === "?") {
    return key
  }
  return key.toUpperCase()
}

export function parseShortcutKeys(shortcut: string): string[] {
  const separator = shortcut.includes("+") ? "+" : " "
  return shortcut.split(separator).map(getKeyDisplay)
}

export type ShortcutContext = "global" | "chat"

export interface AppShortcut {
  id: string
  keys: string
  description: string
  context?: ShortcutContext
}

export const APP_SHORTCUTS = [
  {
    id: "command-palette",
    keys: "mod+k",
    description: "Toggle command palette",
  },
  { id: "toggle-sidebar", keys: "mod+b", description: "Toggle sidebar" },
  { id: "toggle-theme", keys: "t", description: "Toggle theme" },
  { id: "new-chat", keys: "g n", description: "New chat" },
  { id: "go-home", keys: "g h", description: "Go to home" },
  { id: "go-settings", keys: "g s", description: "Go to settings" },
  { id: "search-chats", keys: "g c", description: "Search chats" },
  {
    id: "focus-chat",
    keys: "/",
    description: "Focus chat input",
    context: "chat",
  },
  { id: "show-shortcuts", keys: "?", description: "Show keyboard shortcuts" },
] as const satisfies readonly AppShortcut[]

const HIDDEN_SHORTCUTS = [
  { id: "section-jump", keys: "F6", description: "Jump between sections" },
] as const satisfies readonly AppShortcut[]

const ALL_SHORTCUTS = [...APP_SHORTCUTS, ...HIDDEN_SHORTCUTS] as const

export type ShortcutId = (typeof ALL_SHORTCUTS)[number]["id"]

type ShortcutEntry = (typeof ALL_SHORTCUTS)[number]
export const SHORTCUTS_BY_ID = Object.fromEntries(
  ALL_SHORTCUTS.map((s) => [s.id, s])
) as Record<ShortcutId, ShortcutEntry>

export function getAriaKeyShortcut(keys: string): string {
  if (!keys.includes("+")) {
    return keys.toUpperCase()
  }
  return keys
    .replace(/shift/gi, "Shift")
    .replace(/mod/gi, isMac() ? "Meta" : "Control")
    .split("+")
    .map((k) => k.charAt(0).toUpperCase() + k.slice(1))
    .join("+")
}

function formatShortcutKeys(shortcut: string): string {
  const keys = parseShortcutKeys(shortcut)
  if (shortcut.includes(" ")) {
    return keys.join(" ")
  }
  // Use "+" separator if any key is a word (like "Ctrl"), otherwise no separator (for symbols like ⌘)
  const hasWordKey = keys.some((k) => k.length > 1)
  return keys.join(hasWordKey ? "+" : "")
}

export function formatTooltipWithShortcut(
  label: string,
  shortcut: string
): string {
  return `${label} (${formatShortcutKeys(shortcut)})`
}

export function getShortcutDisplay(id: ShortcutId): string {
  return formatShortcutKeys(SHORTCUTS_BY_ID[id].keys)
}

export function getShortcutsForContext(
  context: ShortcutContext | null
): readonly AppShortcut[] {
  return APP_SHORTCUTS.filter((shortcut) => {
    const ctx = "context" in shortcut ? shortcut.context : undefined
    return !ctx || ctx === context
  })
}

export function getGSequenceDescription(): string {
  return APP_SHORTCUTS.filter((s) => s.keys.startsWith("g "))
    .map((s) => {
      const key = s.keys.split(" ")[1]
      const desc = s.description.toLowerCase()
      return `${key}: ${desc}`
    })
    .join(", ")
}
