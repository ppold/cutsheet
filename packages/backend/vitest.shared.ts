import { DATABASE_URL } from "./db.config"

export const isCI = process.env.CI === "true"

/**
 * Mock argon2 service binding for tests.
 * Uses a simple encoding scheme that allows hash/verify to work
 * without the real argon2 WASM worker.
 */
async function mockArgon2Handler(request: Request): Promise<Response> {
  const url = new URL(request.url)

  if (url.pathname === "/hash") {
    const body = (await request.json()) as { password: string }
    // Create a mock hash that encodes the password (NOT secure, only for tests)
    const encoded = Buffer.from(body.password).toString("base64")
    const mockHash = `$argon2id$v=19$m=19456,t=2,p=1$mockSalt$${encoded}`
    return Response.json({ hash: mockHash })
  }

  if (url.pathname === "/verify") {
    const body = (await request.json()) as { password: string; hash: string }
    // Extract the encoded password from the hash and compare
    const parts = body.hash.split("$")
    const storedEncoded = parts.at(-1)
    const inputEncoded = Buffer.from(body.password).toString("base64")
    const matches = storedEncoded === inputEncoded
    return Response.json({ matches })
  }

  return new Response("Not found", { status: 404 })
}

export const sharedMiniflare = {
  compatibilityDate: "2025-01-01",
  compatibilityFlags: ["nodejs_compat"],
  hyperdrives: {
    DB: DATABASE_URL,
  },
  r2Buckets: ["R2"],
  ratelimits: {
    RATE_LIMIT_AVATAR: { simple: { limit: 1, period: 60 } },
  },
  durableObjects: {
    EMAIL_GUARD: "EmailGuard",
    USER_REALTIME: "UserRealtime",
  },
  workflows: {
    TITLE_WORKFLOW: {
      name: "title-generation",
      className: "TitleGenerationWorkflow",
    },
  },
  serviceBindings: {
    ARGON2: mockArgon2Handler,
  },
  bindings: {
    LOG_LEVEL: "error",
    BETTER_AUTH_SECRET: "test-secret-key-for-testing-only",
    BETTER_AUTH_URL: "http://localhost:3000",
    ANTHROPIC_API_KEY: "test-api-key",
    USE_MOCK_AI: "true",
    USE_MOCK_IMAGES: "true",
  },
}

export const sharedSsr = {
  noExternal: ["uuid", "typeid-js"],
}
