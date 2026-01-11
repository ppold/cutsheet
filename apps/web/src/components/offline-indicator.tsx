import { WifiOff } from "lucide-react"
import { useEffect, useState } from "react"
import { cn } from "#lib/utils"

export function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false)
      setTimeout(() => setIsVisible(false), 300)
    }

    const handleOffline = () => {
      setIsVisible(true)
      requestAnimationFrame(() => setIsOffline(true))
    }

    if (!navigator.onLine) {
      setIsVisible(true)
      setIsOffline(true)
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  if (!isVisible) {
    return null
  }

  return (
    <output
      aria-live="polite"
      className={cn(
        "fixed top-[var(--header-height)] right-0 left-0 z-50",
        "flex items-center justify-center gap-2 px-4 py-2",
        "bg-warning text-warning-foreground",
        "font-medium text-sm",
        "transition-all duration-slow ease-out",
        isOffline ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"
      )}
    >
      <WifiOff className="size-4" />
      <span>You're offline. Some features may be unavailable.</span>
    </output>
  )
}
