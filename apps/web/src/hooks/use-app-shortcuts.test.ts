import { act, renderHook } from "@testing-library/react"
import { useHotkeys } from "react-hotkeys-hook"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useAppShortcuts } from "./use-app-shortcuts"

const mockUseHotkeys = vi.mocked(useHotkeys)
const mockUseAnnounce = vi.fn(() => vi.fn())
const mockUseKeyboardPreferences = vi.fn(() => ({
  characterShortcutsEnabled: true,
  setCharacterShortcutsEnabled: vi.fn(),
}))

vi.mock("#lib/announcer", () => ({
  useAnnounce: () => mockUseAnnounce(),
}))

vi.mock("#lib/dom-focus", () => ({
  focusChatInput: vi.fn(() => true),
  openSidebarAndFocusSearch: vi.fn(),
  focusSection: vi.fn(),
  getVisibleSections: vi.fn(() => ["content-area", "sidebar"]),
  isFormElement: vi.fn(() => false),
}))

vi.mock("#lib/keyboard", () => ({
  getGSequenceDescription: vi.fn(() => "h: home, n: new"),
  SHORTCUTS_BY_ID: {
    "command-palette": { keys: "mod+k" },
    "toggle-sidebar": { keys: "mod+b" },
    "section-jump": { keys: "F6" },
  },
}))

vi.mock("#lib/keyboard-preferences", () => ({
  useKeyboardPreferences: () => mockUseKeyboardPreferences(),
  KeyboardPreferencesProvider: ({ children }: { children: React.ReactNode }) =>
    children,
}))

vi.mock("react-hotkeys-hook", () => ({
  useHotkeys: vi.fn(),
}))

vi.mock("@tanstack/react-router", () => ({
  useNavigate: vi.fn(() => vi.fn()),
}))

vi.mock("sonner", () => ({
  toast: vi.fn(),
}))

describe("useAppShortcuts", () => {
  const mockProps = {
    onNewChat: vi.fn(),
    onToggleCommandPalette: vi.fn(),
    onToggleShortcutsDialog: vi.fn(() => true),
    onOpenSidebar: vi.fn(),
    onToggleSidebar: vi.fn(),
    onToggleTheme: vi.fn(() => "dark" as const),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = `
      <input id="chat-input" type="text" />
      <input id="search-input" type="text" />
      <div id="content-area"></div>
      <div id="sidebar"></div>
    `
  })

  it("should setup hotkeys for modifier shortcuts", () => {
    renderHook(() => useAppShortcuts(mockProps))

    expect(mockUseHotkeys).toHaveBeenCalledWith("mod+k", expect.any(Function))
    expect(mockUseHotkeys).toHaveBeenCalledWith("mod+b", expect.any(Function))
    expect(mockUseHotkeys).toHaveBeenCalledWith("F6", expect.any(Function))
  })

  it("should render without errors when enabled", () => {
    mockUseKeyboardPreferences.mockReturnValue({
      characterShortcutsEnabled: true,
      setCharacterShortcutsEnabled: vi.fn(),
    })

    expect(() => {
      renderHook(() => useAppShortcuts(mockProps))
    }).not.toThrow()
  })

  it("should render without errors when disabled", () => {
    mockUseKeyboardPreferences.mockReturnValue({
      characterShortcutsEnabled: false,
      setCharacterShortcutsEnabled: vi.fn(),
    })

    expect(() => {
      renderHook(() => useAppShortcuts(mockProps))
    }).not.toThrow()
  })

  it("should handle theme toggle shortcut", () => {
    const mockAnnounce = vi.fn()
    mockUseAnnounce.mockReturnValue(mockAnnounce)

    mockUseKeyboardPreferences.mockReturnValue({
      characterShortcutsEnabled: true,
      setCharacterShortcutsEnabled: vi.fn(),
    })

    renderHook(() => useAppShortcuts(mockProps))

    act(() => {
      const tEvent = new KeyboardEvent("keydown", { key: "t" })
      window.dispatchEvent(tEvent)
    })

    expect(mockProps.onToggleTheme).toHaveBeenCalled()
    expect(mockAnnounce).toHaveBeenCalledWith("Dark theme enabled")
  })
})
