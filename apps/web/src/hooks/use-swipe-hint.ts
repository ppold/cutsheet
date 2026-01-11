import { useEffect, useState } from "react"

const STORAGE_KEY = "sidebar-swipe-hint-shown"

export function useSwipeHint() {
  const [shouldShowHint, setShouldShowHint] = useState(false)

  useEffect(() => {
    const isTouchDevice = window.matchMedia("(pointer: coarse)").matches
    const hasShown = localStorage.getItem(STORAGE_KEY)

    if (!isTouchDevice || hasShown) {
      return
    }

    const timer = setTimeout(() => setShouldShowHint(true), 1000)
    return () => clearTimeout(timer)
  }, [])

  const dismissHint = () => {
    setShouldShowHint(false)
    localStorage.setItem(STORAGE_KEY, "true")
  }

  return { shouldShowHint, dismissHint }
}
