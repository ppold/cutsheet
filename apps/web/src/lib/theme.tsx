import { createContext, useContext, useEffect, useState } from "react"

type Theme = "dark" | "light" | "system"
type ResolvedTheme = "dark" | "light"

interface ThemeContextValue {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

const STORAGE_KEY = "theme"

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("system")
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light")

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as Theme | null
    if (stored) {
      setThemeState(stored)
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")

    function applyTheme() {
      const isDark =
        theme === "dark" || (theme === "system" && mediaQuery.matches)

      root.classList.toggle("dark", isDark)
      root.style.colorScheme = isDark ? "dark" : "light"
      setResolvedTheme(isDark ? "dark" : "light")

      const meta = document.querySelector('meta[name="theme-color"]')
      meta?.setAttribute("content", isDark ? "#0a0a0a" : "#ffffff")
    }

    applyTheme()
    mediaQuery.addEventListener("change", applyTheme)
    return () => mediaQuery.removeEventListener("change", applyTheme)
  }, [theme])

  const value = {
    theme,
    resolvedTheme,
    setTheme: (newTheme: Theme) => {
      localStorage.setItem(STORAGE_KEY, newTheme)
      setThemeState(newTheme)
    },
  }

  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider")
  }
  return context
}

function performThemeTransition(
  x: number,
  y: number,
  newTheme: Theme,
  setTheme: (theme: Theme) => void
) {
  const endRadius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y)
  )

  document.documentElement.classList.add("view-transition-active")

  const transition = document.startViewTransition(() => {
    const root = document.documentElement
    const isDark = newTheme === "dark"

    root.classList.toggle("dark", isDark)
    root.style.colorScheme = isDark ? "dark" : "light"

    setTheme(newTheme)
  })

  transition.ready.then(() => {
    const clipPath = [
      `circle(0px at ${x}px ${y}px)`,
      `circle(${endRadius}px at ${x}px ${y}px)`,
    ]

    document.documentElement.animate(
      { clipPath },
      {
        duration: 500,
        easing: "ease-in-out",
        pseudoElement: "::view-transition-new(root)",
      }
    )
  })

  transition.finished.finally(() => {
    document.documentElement.classList.remove("view-transition-active")
  })
}

function canUseViewTransition(): boolean {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches
  return !!document.startViewTransition && !prefersReducedMotion
}

export function toggleThemeWithTransition(
  event: React.MouseEvent,
  currentTheme: Theme,
  setTheme: (theme: Theme) => void
) {
  const newTheme = currentTheme === "light" ? "dark" : "light"

  if (!canUseViewTransition()) {
    setTheme(newTheme)
    return
  }

  performThemeTransition(event.clientX, event.clientY, newTheme, setTheme)
}

export function toggleThemeWithKeyboard(
  currentTheme: Theme,
  setTheme: (theme: Theme) => void
) {
  const newTheme = currentTheme === "light" ? "dark" : "light"

  if (!canUseViewTransition()) {
    setTheme(newTheme)
    return
  }

  const themeButton = document.querySelector<HTMLButtonElement>(
    "[data-theme-toggle]"
  )
  const x = themeButton
    ? themeButton.getBoundingClientRect().left + themeButton.offsetWidth / 2
    : innerWidth / 2
  const y = themeButton
    ? themeButton.getBoundingClientRect().top + themeButton.offsetHeight / 2
    : innerHeight / 2

  performThemeTransition(x, y, newTheme, setTheme)
}

export const themeScript = `(function() {
  var stored = localStorage.getItem('${STORAGE_KEY}');
  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  var isDark = stored === 'dark' || (stored !== 'light' && prefersDark);
  if (isDark) {
    document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = 'dark';
  } else {
    document.documentElement.style.colorScheme = 'light';
  }
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#0a0a0a' : '#ffffff');
})();`
