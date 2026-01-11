import { queryOptions, useSuspenseQuery } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import { createIsomorphicFn, createServerFn } from "@tanstack/react-start"
import { getRequestHeaders } from "@tanstack/react-start/server"
import { inferAdditionalFields } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"
import { authLogger } from "#lib/client-logger"

const additionalFieldsPlugin = inferAdditionalFields({
  user: {
    avatarHash: { type: "string", required: false },
    avatarPlaceholder: { type: "string", required: false },
    avatarOrigin: { type: "string", required: false },
  },
})

const sharedFetchOptions = {
  onError: (context: { response: Response }) => {
    if (context.response.status === 429) {
      const retryAfter = context.response.headers.get("X-Retry-After")
      authLogger.warn(`Rate limit exceeded. Retry after ${retryAfter} seconds`)
    }
  },
}

const getAuthClient = createIsomorphicFn()
  .client(() =>
    createAuthClient({
      baseURL: `${window.location.origin}/api/auth`,
      plugins: [additionalFieldsPlugin],
      fetchOptions: sharedFetchOptions,
    })
  )
  .server(() =>
    createAuthClient({
      baseURL: "http://backend/api/auth",
      plugins: [additionalFieldsPlugin],
      fetchOptions: {
        ...sharedFetchOptions,
        customFetchImpl: async (
          input: RequestInfo | URL,
          init?: RequestInit
        ) => {
          const requestHeaders = getRequestHeaders()
          const { env } = await import("cloudflare:workers")
          const mergedHeaders = new Headers(init?.headers)
          for (const [key, value] of requestHeaders.entries()) {
            if (!mergedHeaders.has(key)) {
              mergedHeaders.set(key, value)
            }
          }
          return env.backend.fetch(
            new Request(input, { ...init, headers: mergedHeaders })
          )
        },
      },
    })
  )

export const authClient = getAuthClient()

export const { signIn, signOut, getSession, resetPassword } = authClient

type OriginalSignUpParams = Parameters<typeof authClient.signUp.email>[0]
export type SignUpEmailParams = Omit<
  OriginalSignUpParams,
  "avatarHash" | "avatarPlaceholder" | "avatarOrigin"
>

export const signUp = {
  email: (params: SignUpEmailParams) =>
    authClient.signUp.email(params as OriginalSignUpParams),
}

export type Session = typeof authClient.$Infer.Session
export type SessionUser = Session["user"]

export const SESSION_QUERY_KEY = ["session"] as const
export const SESSIONS_QUERY_KEY = ["sessions"] as const

interface SessionData {
  id: string
  token: string
  expiresAt: Date
  ipAddress?: string | null
  userAgent?: string | null
  createdAt: Date
}

export const sessionsQueryOptions = queryOptions({
  staleTime: 5 * 60 * 1000,
  gcTime: 10 * 60 * 1000,
  queryKey: SESSIONS_QUERY_KEY,
  queryFn: async () => {
    const result = await authClient.listSessions()
    return (result.data ?? []) as SessionData[]
  },
})

export const getSessionFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<Session | null> => {
    const { data } = await getSession()
    return data ?? null
  }
)

export const sessionQueryOptions = queryOptions({
  queryKey: SESSION_QUERY_KEY,
  queryFn: getSessionFn,
  staleTime: 60 * 1000,
  refetchOnMount: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
})

/**
 * Query-based session hook. Use when you need reactivity to session changes.
 *
 * The session query is invalidated after profile updates (avatar, name, etc.),
 * so components using this hook will re-render with fresh user data.
 *
 * Use cases: Settings page, profile editing components.
 *
 * @see useAuthSession for read-only access from route context
 */
export function useSession() {
  return useSuspenseQuery(sessionQueryOptions)
}

const authenticatedRouteApi = getRouteApi("/_authenticated")

/**
 * Route context-based session hook. Use for read-only access to user data.
 *
 * Reads from TanStack Router's route context, populated in _authenticated beforeLoad.
 * Does NOT react to session query invalidations - only updates on navigation.
 *
 * Use cases: Most authenticated components that just need to display user info.
 *
 * @see useSession for reactive access that updates on profile changes
 */
export function useAuthSession() {
  return authenticatedRouteApi.useRouteContext()
}
