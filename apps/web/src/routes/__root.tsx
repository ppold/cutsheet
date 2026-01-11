import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useMatches,
} from "@tanstack/react-router"
import { useEffect } from "react"
import { Toaster } from "sonner"
import { ErrorBoundary } from "#components/error-boundary"
import { AppHeader } from "#components/layout/app-header"
import { OfflineIndicator } from "#components/offline-indicator"

import { Button } from "#components/ui/button"
import { AnnouncerProvider } from "#lib/announcer"
import { sessionQueryOptions } from "#lib/auth-client"
import { KeyboardPreferencesProvider } from "#lib/keyboard-preferences"
import { getClientSidebarState } from "#lib/sidebar-state"
import { ThemeProvider, themeScript, useTheme } from "#lib/theme"

import appCss from "../global.css?url"

export const Route = createRootRouteWithContext<{
  queryClient: import("@tanstack/react-query").QueryClient
}>()({
  beforeLoad: async ({ context, serverContext }) => {
    const session =
      await context.queryClient.ensureQueryData(sessionQueryOptions)
    const timezone =
      serverContext?.timezone ??
      (typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : "UTC")
    const sidebarOpen = serverContext?.sidebarOpen ?? getClientSidebarState()
    return { session, timezone, sidebarOpen }
  },
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      {
        title: "Cutsheet",
      },
      {
        name: "description",
        content: "Your personal AI chat assistant",
      },
      {
        name: "theme-color",
        content: "#ffffff",
      },
      {
        name: "mobile-web-app-capable",
        content: "yes",
      },
      {
        name: "apple-mobile-web-app-status-bar-style",
        content: "default",
      },
      {
        name: "apple-mobile-web-app-title",
        content: "Cutsheet",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "icon",
        type: "image/svg+xml",
        href: "/favicon.svg",
      },
      {
        rel: "apple-touch-icon",
        href: "/apple-touch-icon.png",
      },
      {
        rel: "manifest",
        href: "/manifest.webmanifest",
      },
    ],
  }),

  component: RootComponent,
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

const splashStyles = `
#splash{display:none}
@media(display-mode:standalone){#splash{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:var(--background)}}
.hydrated #splash{display:none}
`

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Splash screen CSS - static, not user input */}
        <style dangerouslySetInnerHTML={{ __html: splashStyles }} />
      </head>
      <body>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Required for flash-free theme - script is static, not user input */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <div id="splash">
          <svg
            aria-hidden="true"
            height="48"
            viewBox="0 0 32 32"
            width="48"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect fill="#c4003a" height="32" width="32" />
            <text
              fill="#fff"
              fontFamily="system-ui,-apple-system,sans-serif"
              fontSize="22"
              fontWeight="700"
              textAnchor="middle"
              x="16"
              y="24"
            >
              D
            </text>
          </svg>
        </div>
        {children}
      </body>
    </html>
  )
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme()
  return (
    <Toaster richColors theme={resolvedTheme === "dark" ? "dark" : "light"} />
  )
}

function RootComponent() {
  const matches = useMatches()
  const isAuthenticated = matches.some((m) => m.routeId === "/_authenticated")

  useEffect(() => {
    document.body.classList.add("hydrated")
  }, [])

  return (
    <ThemeProvider>
      <KeyboardPreferencesProvider>
        <AnnouncerProvider>
          {!isAuthenticated && <AppHeader />}
          <OfflineIndicator />
          <ErrorBoundary>
            <main id="main-content" tabIndex={-1}>
              <Outlet />
            </main>
          </ErrorBoundary>
          <ThemedToaster />
          <Scripts />
        </AnnouncerProvider>
      </KeyboardPreferencesProvider>
    </ThemeProvider>
  )
}

function NotFound() {
  return (
    <div className="grain-texture relative flex min-h-[calc(100dvh-var(--header-height))] flex-col items-center justify-center gap-6 px-4 outline-none">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-muted/30 via-transparent to-transparent" />
      <div className="relative z-10 flex flex-col items-center gap-4 text-center">
        <div className="flex size-20 items-center justify-center rounded-2xl bg-muted/50">
          <span className="font-bold text-4xl text-muted-foreground">404</span>
        </div>
        <div className="space-y-2">
          <h1 className="font-semibold text-xl">Page not found</h1>
          <p className="max-w-sm text-muted-foreground text-sm">
            The page you're looking for doesn't exist or has been moved.
          </p>
        </div>
        <Button asChild className="mt-2 rounded-full px-6">
          <Link to="/">Go home</Link>
        </Button>
      </div>
    </div>
  )
}
