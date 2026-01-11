import { beforeEach, describe, expect, it, vi } from "vitest"

let mockIsMac = true

vi.mock("@tanstack/react-start", () => ({
  createIsomorphicFn: () => {
    const builder = {
      client: (_fn: () => boolean) => {
        // Return a builder that, when .server() is called, returns a function that uses our mock
        return {
          server: () => () => mockIsMac,
        }
      },
      server: (_fn: () => boolean) => {
        return {
          client: () => () => mockIsMac,
        }
      },
    }
    return builder
  },
}))

// Dynamic import to ensure mock is applied before module loads
const {
  APP_SHORTCUTS,
  formatTooltipWithShortcut,
  getAriaKeyShortcut,
  getGSequenceDescription,
  getShortcutDisplay,
  getShortcutsForContext,
  parseShortcutKeys,
  SHORTCUTS_BY_ID,
} = await import("./keyboard")

const descriptionPattern = /^[a-z]: .+$/
const idPattern = /^[a-z-]+$/

describe("parseShortcutKeys", () => {
  beforeEach(() => {
    mockIsMac = true
  })

  it("should parse simple modifier shortcuts", () => {
    expect(parseShortcutKeys("mod+k")).toEqual(["⌘", "K"])
    expect(parseShortcutKeys("shift+mod+k")).toEqual(["⇧", "⌘", "K"])
  })

  it("should parse space-separated sequences", () => {
    expect(parseShortcutKeys("g h")).toEqual(["G", "H"])
    expect(parseShortcutKeys("g n")).toEqual(["G", "N"])
  })

  it("should handle special characters", () => {
    expect(parseShortcutKeys("/")).toEqual(["/"])
    expect(parseShortcutKeys("?")).toEqual(["?"])
  })

  it("should convert to Windows/Linux format", () => {
    mockIsMac = false
    expect(parseShortcutKeys("mod+k")).toEqual(["Ctrl", "K"])
    expect(parseShortcutKeys("shift+mod+k")).toEqual(["⇧", "Ctrl", "K"])
  })

  it("should be case insensitive", () => {
    expect(parseShortcutKeys("MOD+K")).toEqual(["⌘", "K"])
    expect(parseShortcutKeys("Mod+K")).toEqual(["⌘", "K"])
  })
})

describe("getAriaKeyShortcut", () => {
  beforeEach(() => {
    mockIsMac = true
  })

  it("should format single key shortcuts", () => {
    expect(getAriaKeyShortcut("/")).toBe("/")
    expect(getAriaKeyShortcut("?")).toBe("?")
    expect(getAriaKeyShortcut("t")).toBe("T")
  })

  it("should format modifier shortcuts for Mac", () => {
    expect(getAriaKeyShortcut("mod+k")).toBe("Meta+K")
    expect(getAriaKeyShortcut("shift+mod+k")).toBe("Shift+Meta+K")
  })

  it("should format modifier shortcuts for Windows/Linux", () => {
    mockIsMac = false
    expect(getAriaKeyShortcut("mod+k")).toBe("Control+K")
    expect(getAriaKeyShortcut("shift+mod+k")).toBe("Shift+Control+K")
  })

  it("should handle mixed case", () => {
    expect(getAriaKeyShortcut("MOD+K")).toBe("Meta+K")
    expect(getAriaKeyShortcut("Shift+Mod+K")).toBe("Shift+Meta+K")
  })
})

describe("formatTooltipWithShortcut", () => {
  beforeEach(() => {
    mockIsMac = true
  })

  it("should format tooltips with shortcuts", () => {
    expect(formatTooltipWithShortcut("New chat", "g n")).toBe("New chat (G N)")
    expect(formatTooltipWithShortcut("Toggle sidebar", "mod+b")).toBe(
      "Toggle sidebar (⌘B)"
    )
  })

  it("should format tooltips with special characters", () => {
    expect(formatTooltipWithShortcut("Focus input", "/")).toBe(
      "Focus input (/)"
    )
    expect(formatTooltipWithShortcut("Help", "?")).toBe("Help (?)")
  })

  it("should handle Windows/Linux format", () => {
    mockIsMac = false
    expect(formatTooltipWithShortcut("Toggle sidebar", "mod+b")).toBe(
      "Toggle sidebar (Ctrl+B)"
    )
  })
})

describe("getShortcutDisplay", () => {
  beforeEach(() => {
    mockIsMac = true
  })

  it("should return formatted shortcut display", () => {
    expect(getShortcutDisplay("command-palette")).toBe("⌘K")
    expect(getShortcutDisplay("new-chat")).toBe("G N")
    expect(getShortcutDisplay("focus-chat")).toBe("/")
  })

  it("should handle Windows/Linux format", () => {
    mockIsMac = false
    expect(getShortcutDisplay("command-palette")).toBe("Ctrl+K")
    expect(getShortcutDisplay("new-chat")).toBe("G N")
  })
})

describe("getShortcutsForContext", () => {
  it("should return all shortcuts for global context", () => {
    const globalShortcuts = getShortcutsForContext("global")
    expect(globalShortcuts.length).toBeGreaterThan(0)
    for (const shortcut of globalShortcuts) {
      const ctx = "context" in shortcut ? shortcut.context : undefined
      expect(!ctx || ctx === "global").toBe(true)
    }
  })

  it("should return only chat shortcuts for chat context", () => {
    const chatShortcuts = getShortcutsForContext("chat")
    expect(chatShortcuts.length).toBeGreaterThan(0)
    for (const shortcut of chatShortcuts) {
      const ctx = "context" in shortcut ? shortcut.context : undefined
      expect(!ctx || ctx === "chat").toBe(true)
    }
    expect(
      chatShortcuts.some(
        (s: unknown) => (s as { id: string }).id === "focus-chat"
      )
    ).toBe(true)
  })

  it("should return shortcuts without context when no context provided", () => {
    const allShortcuts = getShortcutsForContext(null)
    expect(allShortcuts.length).toBe(8)
  })
})

describe("getGSequenceDescription", () => {
  it("should return description of all g-sequences", () => {
    const description = getGSequenceDescription()
    expect(description).toContain("h: go to home")
    expect(description).toContain("s: go to settings")
    expect(description).toContain("n: new chat")
    expect(description).toContain("c: search chats")
  })

  it("should format descriptions consistently", () => {
    const description = getGSequenceDescription()
    const parts = description.split(", ")
    expect(parts).toHaveLength(4)
    for (const part of parts) {
      expect(part).toMatch(descriptionPattern)
    }
  })
})

describe("Constants", () => {
  it("should have consistent shortcut definitions", () => {
    expect(APP_SHORTCUTS).toHaveLength(9)
    expect(SHORTCUTS_BY_ID).toBeDefined()

    for (const shortcut of APP_SHORTCUTS) {
      expect(shortcut).toHaveProperty("id")
      expect(shortcut).toHaveProperty("keys")
      expect(shortcut).toHaveProperty("description")
      expect(typeof shortcut.id).toBe("string")
      expect(typeof shortcut.keys).toBe("string")
      expect(typeof shortcut.description).toBe("string")
      expect(shortcut.id).toMatch(idPattern)
    }
  })

  it("should have all shortcuts indexed by ID", () => {
    for (const shortcut of APP_SHORTCUTS) {
      expect(
        SHORTCUTS_BY_ID[shortcut.id as keyof typeof SHORTCUTS_BY_ID]
      ).toBeDefined()
      expect(
        SHORTCUTS_BY_ID[shortcut.id as keyof typeof SHORTCUTS_BY_ID]
      ).toEqual(shortcut)
    }
  })

  it("should have unique IDs", () => {
    const ids = APP_SHORTCUTS.map((s) => s.id)
    const uniqueIds = [...new Set(ids)]
    expect(ids).toEqual(uniqueIds)
  })

  it("should have context-aware shortcuts properly marked", () => {
    const chatShortcuts = APP_SHORTCUTS.filter(
      (s: unknown) => (s as { context?: string }).context === "chat"
    )
    expect(chatShortcuts).toHaveLength(1)

    for (const shortcut of chatShortcuts) {
      expect(["focus-chat"]).toContain(shortcut.id)
    }
  })
})
