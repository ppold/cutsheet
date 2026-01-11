import { createContext, useCallback, useContext, useState } from "react"

const AnnouncerContext = createContext<((message: string) => void) | null>(null)

export function AnnouncerProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState("")

  const announce = useCallback((text: string) => {
    setMessage("")
    requestAnimationFrame(() => setMessage(text))
  }, [])

  return (
    <AnnouncerContext.Provider value={announce}>
      {children}
      <div aria-atomic="true" aria-live="polite" className="sr-only">
        {message}
      </div>
    </AnnouncerContext.Provider>
  )
}

export function useAnnounce() {
  const context = useContext(AnnouncerContext)
  if (!context) {
    throw new Error("useAnnounce must be used within AnnouncerProvider")
  }
  return context
}
