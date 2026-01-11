import { env } from "cloudflare:workers"
import handler, { createServerEntry } from "@tanstack/react-start/server-entry"
import { createRemoteJWKSet, jwtVerify } from "jose"
import { parseSidebarCookie } from "#lib/sidebar-state"

interface RequestContext {
  timezone: string
  sidebarOpen: boolean
}

declare module "@tanstack/react-start" {
  interface Register {
    server: {
      requestContext: RequestContext
    }
  }
}

const BASE_SECURITY_HEADERS = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
} as const

function getContentSecurityPolicy(): string {
  const imgSources = [
    "'self'",
    "data:",
    "blob:",
    "https://*.googleusercontent.com",
  ]

  if (env.PRODUCTION_URL) {
    imgSources.push(env.PRODUCTION_URL)
  }

  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSources.join(" ")}`,
    "frame-src https://challenges.cloudflare.com",
    "connect-src 'self' blob:",
  ].join("; ")
}

function addSecurityHeaders(response: Response): Response {
  const newHeaders = new Headers(response.headers)
  for (const [key, value] of Object.entries(BASE_SECURITY_HEADERS)) {
    newHeaders.set(key, value)
  }
  newHeaders.set("Content-Security-Policy", getContentSecurityPolicy())
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  })
}

async function verifyCloudflareAccess(
  request: Request
): Promise<Response | null> {
  const teamDomain = env.CLOUDFLARE_ACCESS_TEAM_DOMAIN
  const policyAud = env.CLOUDFLARE_ACCESS_AUD

  if (!(teamDomain && policyAud)) {
    return null
  }

  const token = request.headers.get("cf-access-jwt-assertion")

  if (!token) {
    return new Response("Missing required CF Access JWT", {
      status: 403,
      headers: { "Content-Type": "text/plain" },
    })
  }

  try {
    const JWKS = createRemoteJWKSet(
      new URL(`${teamDomain}/cdn-cgi/access/certs`)
    )

    await jwtVerify(token, JWKS, {
      issuer: teamDomain,
      audience: policyAud,
    })

    return null
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"
    return new Response(`Invalid token: ${message}`, {
      status: 403,
      headers: { "Content-Type": "text/plain" },
    })
  }
}

function forwardToWorker(request: Request, worker: Fetcher): Promise<Response> {
  const url = new URL(request.url)
  const workerUrl = new URL(url.pathname + url.search, "http://worker")

  const workerRequest = new Request(workerUrl.toString(), {
    method: request.method,
    headers: request.headers,
    body: request.body,
    redirect: "manual",
  })

  return worker.fetch(workerRequest)
}

function getTimezone(request: Request): string {
  const cf = (request as Request & { cf?: { timezone?: string } }).cf
  return cf?.timezone ?? "UTC"
}

function getSidebarOpen(request: Request): boolean {
  const cookie = request.headers.get("cookie") ?? ""
  return parseSidebarCookie(cookie)
}

export default createServerEntry({
  async fetch(request) {
    const accessResponse = await verifyCloudflareAccess(request)
    if (accessResponse) {
      return addSecurityHeaders(accessResponse)
    }

    const url = new URL(request.url)

    if (url.pathname.startsWith("/pubsub/")) {
      return forwardToWorker(request, env.backend)
    }

    if (url.pathname.startsWith("/agents/")) {
      return forwardToWorker(request, env.backend)
    }

    if (url.pathname.startsWith("/api/")) {
      const response = await forwardToWorker(request, env.backend)
      return addSecurityHeaders(response)
    }

    // TanStack Start's virtual CSS module for route-specific styles is served by Vite's
    // Node.js middleware (viteDevServer.middlewares), which doesn't run in Cloudflare Workers.
    // Since we use Tailwind with a global stylesheet (global.css via ?url import), routes don't
    // have route-specific CSS imports, so returning empty CSS is functionally correct.
    // See: @tanstack/start-plugin-core/src/dev-server-plugin/plugin.ts
    if (url.pathname.startsWith("/@tanstack-start/styles.css")) {
      return new Response("", {
        headers: { "Content-Type": "text/css" },
      })
    }

    const context = {
      timezone: getTimezone(request),
      sidebarOpen: getSidebarOpen(request),
    }
    const response = await handler.fetch(request, { context })

    return addSecurityHeaders(response)
  },
})
