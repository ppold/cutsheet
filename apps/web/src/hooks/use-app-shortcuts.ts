import { useNavigate } from "@tanstack/react-router"
import { useEffect, useRef } from "react"
import { useHotkeys } from "react-hotkeys-hook"
import { toast } from "sonner"
import { useAnnounce } from "#lib/announcer"
import {
  focusChatInput,
  focusSection,
  getVisibleSections,
  isFormElement,
  openSidebarAndFocusSearch,
} from "#lib/dom-focus"
import { getGSequenceDescription, SHORTCUTS_BY_ID } from "#lib/keyboard"
import { useKeyboardPreferences } from "#lib/keyboard-preferences"

interface AppShortcutsOptions {
  onNewChat: () => void
  onToggleCommandPalette: () => void
  onToggleShortcutsDialog: () => boolean
  onOpenSidebar: () => void
  onToggleSidebar: () => void
  onToggleTheme: () => "light" | "dark"
}

const SEQUENCE_TIMEOUT = 1000
const SEQUENCE_TOAST_ID = "keyboard-sequence"

export function useAppShortcuts({
  onNewChat,
  onToggleCommandPalette,
  onToggleShortcutsDialog,
  onOpenSidebar,
  onToggleSidebar,
  onToggleTheme,
}: AppShortcutsOptions) {
  const navigate = useNavigate()
  const announce = useAnnounce()
  const { characterShortcutsEnabled } = useKeyboardPreferences()
  const pendingPrefixRef = useRef<string | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!characterShortcutsEnabled) {
      return
    }

    function clearPendingTimeout() {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }

    const gSequenceHandlers: Record<string, () => void> = {
      h: () => {
        navigate({ to: "/chat/new" })
        announce("Navigated to home")
      },
      s: () => {
        navigate({ to: "/settings", search: { tab: "profile" } })
        announce("Navigated to settings")
      },
      n: () => {
        onNewChat()
        announce("New chat created")
      },
      c: () => {
        openSidebarAndFocusSearch(onOpenSidebar, (success) => {
          announce(
            success ? "Search chats focused" : "Could not focus search input"
          )
        })
      },
    }

    function handlePendingGSequence(e: KeyboardEvent, key: string): boolean {
      if (pendingPrefixRef.current !== "g") {
        return false
      }
      toast.dismiss(SEQUENCE_TOAST_ID)
      if (key === "escape") {
        pendingPrefixRef.current = null
        clearPendingTimeout()
        return true
      }
      e.preventDefault()
      pendingPrefixRef.current = null
      clearPendingTimeout()
      gSequenceHandlers[key]?.()
      return true
    }

    const singleKeyHandlers: Record<string, () => void> = {
      "/": () => {
        const focused = focusChatInput()
        if (focused) {
          announce("Chat input focused")
        } else {
          announce("No chat input on this page")
        }
      },
      "?": () => {
        const isNowOpen = onToggleShortcutsDialog()
        announce(
          isNowOpen
            ? "Keyboard shortcuts dialog opened"
            : "Keyboard shortcuts dialog closed"
        )
      },
      t: () => {
        const newTheme = onToggleTheme()
        announce(`${newTheme === "dark" ? "Dark" : "Light"} theme enabled`)
      },
    }

    function startGSequence() {
      pendingPrefixRef.current = "g"
      clearPendingTimeout()
      toast("g ...", {
        id: SEQUENCE_TOAST_ID,
        duration: SEQUENCE_TIMEOUT,
        description: getGSequenceDescription(),
      })
      timeoutRef.current = setTimeout(() => {
        pendingPrefixRef.current = null
        toast.dismiss(SEQUENCE_TOAST_ID)
      }, SEQUENCE_TIMEOUT)
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (isFormElement(e.target)) {
        return
      }

      const key = e.key.toLowerCase()

      if (handlePendingGSequence(e, key)) {
        return
      }

      if (key === "g") {
        startGSequence()
        return
      }

      const handler = singleKeyHandlers[key]
      if (handler) {
        e.preventDefault()
        handler()
      }
    }

    function handleFocusIn(e: FocusEvent) {
      if (pendingPrefixRef.current && isFormElement(e.target)) {
        pendingPrefixRef.current = null
        clearPendingTimeout()
        toast.dismiss(SEQUENCE_TOAST_ID)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("focusin", handleFocusIn)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("focusin", handleFocusIn)
      clearPendingTimeout()
    }
  }, [
    characterShortcutsEnabled,
    navigate,
    announce,
    onNewChat,
    onToggleShortcutsDialog,
    onOpenSidebar,
    onToggleTheme,
  ])

  useHotkeys(SHORTCUTS_BY_ID["command-palette"].keys, (e) => {
    e.preventDefault()
    onToggleCommandPalette()
  })

  useHotkeys(SHORTCUTS_BY_ID["toggle-sidebar"].keys, (e) => {
    e.preventDefault()
    onToggleSidebar()
  })

  useHotkeys(SHORTCUTS_BY_ID["section-jump"].keys, (e) => {
    e.preventDefault()
    const visibleSections = getVisibleSections()
    if (visibleSections.length === 0) {
      announce("No sections available")
      return
    }

    const currentSectionId = visibleSections.find((sectionId) => {
      const element = document.getElementById(sectionId)
      return element?.contains(document.activeElement)
    })
    const currentIndex = currentSectionId
      ? visibleSections.indexOf(currentSectionId)
      : -1

    const direction = e.shiftKey ? -1 : 1
    let nextIndex: number
    if (currentIndex === -1) {
      nextIndex = direction > 0 ? 0 : visibleSections.length - 1
    } else {
      nextIndex =
        (currentIndex + direction + visibleSections.length) %
        visibleSections.length
    }

    const nextSectionId = visibleSections[nextIndex]
    if (!nextSectionId) {
      return
    }

    focusSection(nextSectionId)
    const sectionName = nextSectionId.replace("-", " ")
    const capitalizedName =
      sectionName.charAt(0).toUpperCase() + sectionName.slice(1)
    announce(`${capitalizedName} section`)
  })
}
