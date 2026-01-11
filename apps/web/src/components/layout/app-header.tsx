import { Link } from "@tanstack/react-router"
import { Moon, Sun } from "lucide-react"
import { Button } from "#components/ui/button"
import { useSession } from "#lib/auth-client"
import { toggleThemeWithTransition, useTheme } from "#lib/theme"

export function AppHeader() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <header className="flex h-[var(--header-height)] items-center justify-between border-b bg-background px-3 md:px-4">
      <div className="flex items-center gap-1 md:gap-2">
        <Link className="font-semibold text-lg" to="/">
          {"Cutsheet"}
        </Link>
      </div>
      <div className="flex items-center gap-1 md:gap-2">
        <Button
          className="size-10 md:size-9"
          onClick={(e) => toggleThemeWithTransition(e, resolvedTheme, setTheme)}
          size="icon"
          variant="ghost"
        >
          <Sun className="hidden size-5 dark:block" />
          <Moon className="block size-5 dark:hidden" />
          <span className="sr-only">Toggle theme</span>
        </Button>
        <AuthSection />
      </div>
    </header>
  )
}

function AuthSection() {
  const { data: session } = useSession()

  if (!session) {
    return (
      <Button asChild size="sm" variant="outline">
        <Link to="/auth/sign-in">Sign in</Link>
      </Button>
    )
  }

  return null
}
