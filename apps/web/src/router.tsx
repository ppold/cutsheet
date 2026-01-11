import { QueryClient } from "@tanstack/react-query"
import { createRouter } from "@tanstack/react-router"
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query"

import { RouteSpinner } from "#components/route-spinner"
import { DEFAULT_STALE_TIME } from "#lib/constants"
import { routeTree } from "./routeTree.gen"

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_STALE_TIME,
        gcTime: 1000 * 60 * 60 * 24,
        networkMode: "offlineFirst",
        retry: (failureCount, error) => {
          if (error && typeof error === "object" && "status" in error) {
            const status = error.status as number
            if (status >= 400 && status < 500) {
              return false
            }
          }
          return failureCount < 3
        },
      },
      mutations: {
        networkMode: "offlineFirst",
        retry: 1,
      },
    },
  })

  const router = createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    defaultPendingComponent: RouteSpinner,
    defaultPendingMs: 100,
    defaultPendingMinMs: 200,
    context: { queryClient },
  })

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
  })

  return router
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }

  interface RouterContext {
    queryClient: QueryClient
  }
}
