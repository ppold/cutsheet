import { createContext, useContext, useEffect, useState } from "react"

interface KeyboardPreferencesContextValue {
  characterShortcutsEnabled: boolean
  setCharacterShortcutsEnabled: (enabled: boolean) => void
}

const KeyboardPreferencesContext =
  createContext<KeyboardPreferencesContextValue | null>(null)

const STORAGE_KEY = "keyboard-character-shortcuts"

export function KeyboardPreferencesProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [characterShortcutsEnabled, setCharacterShortcutsEnabledState] =
    useState(true)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored !== null) {
      setCharacterShortcutsEnabledState(stored === "true")
    }
  }, [])

  const setCharacterShortcutsEnabled = (enabled: boolean) => {
    localStorage.setItem(STORAGE_KEY, String(enabled))
    setCharacterShortcutsEnabledState(enabled)
  }

  return (
    <KeyboardPreferencesContext
      value={{ characterShortcutsEnabled, setCharacterShortcutsEnabled }}
    >
      {children}
    </KeyboardPreferencesContext>
  )
}

export function useKeyboardPreferences() {
  const context = useContext(KeyboardPreferencesContext)
  if (!context) {
    throw new Error(
      "useKeyboardPreferences must be used within KeyboardPreferencesProvider"
    )
  }
  return context
}
