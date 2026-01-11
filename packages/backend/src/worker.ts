import { contract } from "@cutsheet/core/contract"
import type { LogLevel } from "@logtape/logtape"
import { CloudflareRatelimiter } from "@orpc/experimental-ratelimit/cloudflare-ratelimit"
import { OpenAPIHandler } from "@orpc/openapi/fetch"
import { implement, onError } from "@orpc/server"
import { ResponseHeadersPlugin } from "@orpc/server/plugins"
import { routeAgentRequest } from "agents"
import { avatarRouter } from "#features/avatar/avatar.router"
import { chatRouter } from "#features/chat/chat.router"
import { healthRouter } from "#features/health/health.router"
import { messageFeedbackRouter } from "#features/message/message-feedback.router"
import { handlePubsubRoute } from "#features/pubsub/pubsub.router"

import { createModel } from "#lib/ai"
import { createAuth } from "#lib/auth"
import type { BaseContext } from "#lib/context"
import { createDatabase } from "#lib/db"
import { getEmailGuardStub } from "#lib/email-guard"
import { configureLogger, getLogger } from "#lib/logger"
import type { WorkerEnv } from "./env"

export { ChatAgent } from "#features/chat/chat.agent"
export { UserChannel, UserChannelDev } from "#features/pubsub/user-channel"
export { TitleGenerationWorkflow } from "#features/title/title-generation.workflow"
export { EmailGuard } from "#lib/email-guard"

const rootLogger = getLogger(["api"])

const os = implement(contract).$context<BaseContext>()

const router = os.router({
  health: healthRouter,
  chat: chatRouter,
  avatar: avatarRouter,
  messageFeedback: messageFeedbackRouter,
})

export type Router = typeof router

const orpcHandler = new OpenAPIHandler(router, {
  plugins: [new ResponseHeadersPlugin()],
  interceptors: [
    onError((error) => {
      rootLogger.error("oRPC Error: {error}", { error })
    }),
  ],
})

function createRateLimitResponse(result: {
  limit?: number
  remaining?: number
  reset?: number
}) {
  const resetTime = result.reset ?? Date.now()
  const retryAfter = Math.ceil((resetTime - Date.now()) / 1000)
  return new Response(JSON.stringify({ error: "Too many requests" }), {
    status: 429,
    headers: {
      "Content-Type": "application/json",
      "Retry-After": String(retryAfter),
      "RateLimit-Limit": String(result.limit ?? 0),
      "RateLimit-Remaining": String(result.remaining ?? 0),
      "RateLimit-Reset": String(resetTime),
    },
  })
}

function getGoogleConfig(env: WorkerEnv) {
  const clientId = env.GOOGLE_CLIENT_ID
  const clientSecret = env.GOOGLE_CLIENT_SECRET
  const hasCredentials = Boolean(clientId) && Boolean(clientSecret)
  if (!hasCredentials) {
    return undefined
  }
  return { clientId: clientId as string, clientSecret: clientSecret as string }
}

function getEmailConfig(env: WorkerEnv) {
  const { RESEND_API_KEY, RESEND_FROM_EMAIL } = env
  const isConfigured = Boolean(RESEND_API_KEY && RESEND_FROM_EMAIL)
  if (!isConfigured) {
    return undefined
  }
  return {
    apiKey: RESEND_API_KEY as string,
    fromEmail: RESEND_FROM_EMAIL as string,
  }
}

async function checkRateLimits(
  env: WorkerEnv,
  clientIP: string,
  pathname: string,
  method: string
): Promise<Response | null> {
  if (!env.RATE_LIMIT_GENERAL) {
    return null
  }

  const generalLimiter = new CloudflareRatelimiter(env.RATE_LIMIT_GENERAL)
  const generalResult = await generalLimiter.limit(clientIP)
  if (!generalResult.success) {
    return createRateLimitResponse(generalResult)
  }

  const isStreamingEndpoint =
    pathname.endsWith("/messages") && method === "POST"
  if (isStreamingEndpoint && env.RATE_LIMIT_STREAM) {
    const streamLimiter = new CloudflareRatelimiter(env.RATE_LIMIT_STREAM)
    const streamResult = await streamLimiter.limit(clientIP)
    if (!streamResult.success) {
      return createRateLimitResponse(streamResult)
    }
  }

  return null
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: ExecutionContext
  ): Promise<Response> {
    await configureLogger((env.LOG_LEVEL as LogLevel) ?? "info")

    const requestId = request.headers.get("cf-ray") ?? crypto.randomUUID()
    const clientIP = request.headers.get("cf-connecting-ip") ?? "unknown"
    const url = new URL(request.url)

    const rateLimitResponse = await checkRateLimits(
      env,
      clientIP,
      url.pathname,
      request.method
    )
    if (rateLimitResponse) {
      return rateLimitResponse
    }

    const db = await createDatabase(env.DB.connectionString)
    const isDev = env.BETTER_AUTH_URL.includes("localhost")

    const emailGuardStub = getEmailGuardStub(
      env.EMAIL_GUARD as DurableObjectNamespace | undefined
    )

    const auth = createAuth({
      db,
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
      devMode: isDev,
      r2: env.R2,
      argon2: env.ARGON2,
      emailWorker: env.EMAIL_WORKER,
      google: getGoogleConfig(env),
      email: getEmailConfig(env),
      turnstileSecret: env.TURNSTILE_SECRET_KEY,
      emailGuard: emailGuardStub,
      killSwitch: env.KILL_SWITCH,
    })

    if (url.pathname.startsWith("/api/auth")) {
      return auth.handler(request)
    }

    // Route agent requests (WebSocket + HTTP) to the Agent SDK
    if (url.pathname.startsWith("/agents/")) {
      const agentResponse = await routeAgentRequest(request, env)
      if (agentResponse) {
        return agentResponse
      }
    }

    if (url.pathname.startsWith("/pubsub/")) {
      const pubsubResponse = await handlePubsubRoute(request, {
        auth,
        env,
        allowedOrigin: env.BETTER_AUTH_URL,
      })
      if (pubsubResponse) {
        return pubsubResponse
      }
    }

    const log = rootLogger.with({ requestId })

    const { matched, response } = await orpcHandler.handle(request, {
      prefix: "/api",
      context: {
        db,
        auth,
        env,
        request,
        headers: request.headers,
        log,
        model: createModel({
          apiKey: env.ANTHROPIC_API_KEY,
          useMock: env.USE_MOCK_AI === "true",
        }),
        waitUntil: (p: Promise<unknown>) => ctx.waitUntil(p),
      },
    })

    if (matched && response) {
      return response
    }

    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    })
  },
}
