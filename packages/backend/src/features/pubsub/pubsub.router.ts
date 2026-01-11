import { routePartykitRequest } from "partyserver"
import type { Auth } from "#lib/auth"
import type { WorkerEnv } from "../../env"

interface PubsubRouterConfig {
  auth: Auth
  env: WorkerEnv
  allowedOrigin?: string
}

function validateOrigin(
  origin: string | null,
  allowedOrigin: string | undefined
): Response | null {
  if (!(origin && allowedOrigin)) {
    return null
  }
  try {
    const originUrl = new URL(origin)
    const allowedUrl = new URL(allowedOrigin)
    if (originUrl.host !== allowedUrl.host) {
      return new Response("Forbidden: Invalid origin", { status: 403 })
    }
    return null
  } catch {
    return new Response("Forbidden: Invalid origin", { status: 403 })
  }
}

function parseChannelPath(
  pathname: string
): { channelType: string; channelEntityId: string } | Response {
  const pathParts = pathname.split("/").filter(Boolean)
  if (pathParts.length < 3 || pathParts[0] !== "pubsub") {
    return new Response("Bad Request: Invalid channel path", { status: 400 })
  }
  const party = pathParts[1]
  const room = pathParts[2]
  if (party !== "user-channel" || !room) {
    return new Response("Bad Request: Unknown channel type", { status: 400 })
  }
  return { channelType: "user", channelEntityId: room }
}

export function handlePubsubRoute(
  request: Request,
  config: PubsubRouterConfig
): Promise<Response | null> {
  return routePartykitRequest(request, config.env, {
    prefix: "pubsub",
    async onBeforeConnect(req) {
      const originError = validateOrigin(
        req.headers.get("Origin"),
        config.allowedOrigin
      )
      if (originError) {
        return originError
      }

      const url = new URL(req.url)
      const channelResult = parseChannelPath(url.pathname)
      if (channelResult instanceof Response) {
        return channelResult
      }

      const session = await config.auth.api.getSession({
        headers: req.headers,
      })

      if (!session?.user) {
        return new Response("Unauthorized: Invalid session", { status: 401 })
      }

      if (session.user.id !== channelResult.channelEntityId) {
        return new Response("Forbidden: Cannot access other user channels", {
          status: 403,
        })
      }

      return req
    },
  })
}
