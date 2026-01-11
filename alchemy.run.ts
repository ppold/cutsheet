import alchemy, { secret } from "alchemy"
import {
  CustomDomain,
  DurableObjectNamespace,
  Hyperdrive,
  Images,
  KVNamespace,
  R2Bucket,
  RateLimit,
  TanStackStart,
  Worker,
  Workflow,
} from "alchemy/cloudflare"
import { GitHubComment } from "alchemy/github"
import { NeonBranch, NeonProject, NeonProjectRef } from "alchemy/neon"
import { Exec } from "alchemy/os"
import { CloudflareStateStore } from "alchemy/state"
import { DATABASE_URL as LOCAL_DB } from "./packages/backend/db.config"
import {
  AccessApplication,
  AccessPolicy,
  getAccessOrganization,
  getWorkersSubdomain,
} from "./packages/infra/src/cloudflare-access"
import { RateLimitingRule } from "./packages/infra/src/rate-limiting-rule"

function required<T>(value: T | undefined, name: string): T {
  if (!value) {
    throw new Error(`${name} is required`)
  }
  return value
}

const PROJECT_NAME = process.env.PROJECT_NAME || "cutsheet"
const CUSTOM_DOMAIN = process.env.CUSTOM_DOMAIN

// Rate limit namespace IDs - must be unique per binding
const RATE_LIMIT_NAMESPACE_GENERAL = 1001
const RATE_LIMIT_NAMESPACE_STREAM = 1002
const RATE_LIMIT_NAMESPACE_AVATAR = 1003

const app = await alchemy(PROJECT_NAME, {
  profile: process.env.ALCHEMY_PROFILE || PROJECT_NAME,
  stateStore:
    process.env.NODE_ENV === "production"
      ? (scope) => new CloudflareStateStore(scope)
      : undefined,
})

// --- Database ---

const databaseUrl = await (async () => {
  if (app.local) {
    return LOCAL_DB
  }

  const neonApiKey = secret(process.env.NEON_API_KEY)

  if (!process.env.PULL_REQUEST) {
    const neonProject = await NeonProject("neon-db", {
      name: PROJECT_NAME,
      region_id: "aws-us-east-1",
      pg_version: 17,
      apiKey: neonApiKey,
    })
    return neonProject.connection_uris[0].connection_uri
  }

  const neonProject = await NeonProjectRef({
    name: PROJECT_NAME,
    apiKey: neonApiKey,
  })

  const prBranch = await NeonBranch(`pr-${process.env.PULL_REQUEST}`, {
    project: neonProject,
    name: `pr-${process.env.PULL_REQUEST}`,
    endpoints: [{ type: "read_write" }],
    apiKey: neonApiKey,
  })

  const prConnectionUri = prBranch.connectionUris[0]
  if (!prConnectionUri) {
    throw new Error("PR branch has no connection URI")
  }
  return prConnectionUri.connection_uri
})()

await Exec("DrizzleMigrate", {
  command: "bun run db:migrate",
  cwd: "./packages/backend",
  env: { ...process.env, DATABASE_URL: databaseUrl },
})

if (process.env.PULL_REQUEST) {
  await Exec("CleanPRData", {
    command: "bun run db:clean-pr",
    cwd: "./packages/backend",
    env: { ...process.env, DATABASE_URL: databaseUrl },
  })
}

if (app.local) {
  await Exec("DevUserSeed", {
    command: "bun run db:seed",
    cwd: "./packages/backend",
    env: { ...process.env, DATABASE_URL: databaseUrl },
  })
}

const db = await Hyperdrive("hyperdrive", {
  origin: databaseUrl,
  dev: { origin: LOCAL_DB },
  caching: { disabled: true },
})

// --- Storage ---

const assets = await R2Bucket("assets")
const killSwitch = await KVNamespace("kill-switch")

// --- Auth URL (needed for Better Auth origin validation) ---

const authUrl = await (async () => {
  if (app.local) {
    return "http://localhost:5173"
  }
  if (process.env.PULL_REQUEST) {
    const subdomain = await getWorkersSubdomain()
    return `https://${PROJECT_NAME}-website-pr-${process.env.PULL_REQUEST}.${subdomain}.workers.dev`
  }
  if (CUSTOM_DOMAIN) {
    return `https://${CUSTOM_DOMAIN}`
  }
  const subdomain = await getWorkersSubdomain()
  return `https://${PROJECT_NAME}-website.${subdomain}.workers.dev`
})()

// --- Email Worker ---

const emailWorker = await Worker("email", {
  cwd: "./packages/email",
  entrypoint: "./src/worker.ts",
  compatibilityFlags: ["nodejs_compat"],
  url: false,
})

// --- Argon2 Worker ---

await Exec("Argon2Build", {
  command: "[ -f dist/shim.js ] || bun run build",
  cwd: "./packages/argon2",
})

const argon2Worker = await Worker("argon2", {
  cwd: "./packages/argon2",
  entrypoint: "./dist/shim.js",
  url: false,
})

// --- Backend ---

const userChannelDO = DurableObjectNamespace("user-channel", {
  className: app.local ? "UserChannelDev" : "UserChannel",
  sqlite: true,
})

const chatAgentDO = DurableObjectNamespace("chat-agent", {
  className: "ChatAgent",
  sqlite: true,
})

export const backend = await Worker("backend", {
  placement: { mode: "smart" },
  cwd: "./packages/backend",
  entrypoint: "./src/worker.ts",
  compatibilityFlags: ["nodejs_compat"],
  url: false,
  routes:
    app.stage === "prod" && CUSTOM_DOMAIN
      ? [
          {
            pattern: `${CUSTOM_DOMAIN}/api/*`,
            zoneId: required(
              process.env.CLOUDFLARE_ZONE_ID,
              "CLOUDFLARE_ZONE_ID"
            ),
          },
          {
            pattern: `${CUSTOM_DOMAIN}/pubsub/*`,
            zoneId: required(
              process.env.CLOUDFLARE_ZONE_ID,
              "CLOUDFLARE_ZONE_ID"
            ),
          },
        ]
      : [],
  bundle: {
    define: { "process.env.NODE_ENV": '"production"' },
    alias: {
      kysely: "./src/lib/kysely-stub.ts",
      mailchecker: "./src/lib/mailchecker-stub.ts",
    },
  } as Record<string, unknown>,
  bindings: {
    DB: db,
    R2: assets,
    IMAGES: Images(),
    EMAIL_WORKER: emailWorker,
    ARGON2: argon2Worker,
    RATE_LIMIT_GENERAL: RateLimit({
      namespace_id: RATE_LIMIT_NAMESPACE_GENERAL,
      simple: { limit: app.local ? 1000 : 60, period: 60 },
    }),
    RATE_LIMIT_STREAM: RateLimit({
      namespace_id: RATE_LIMIT_NAMESPACE_STREAM,
      simple: { limit: app.local ? 100 : 10, period: 60 },
    }),
    RATE_LIMIT_AVATAR: RateLimit({
      namespace_id: RATE_LIMIT_NAMESPACE_AVATAR,
      simple: { limit: app.local ? 100 : 2, period: 60 },
    }),
    EMAIL_GUARD: DurableObjectNamespace("email-guard", {
      className: "EmailGuard",
      sqlite: true,
    }),
    USER_CHANNEL: userChannelDO,
    CHAT_AGENT: chatAgentDO,
    TITLE_WORKFLOW: Workflow("title-generation", {
      workflowName: "title-generation",
      className: "TitleGenerationWorkflow",
    }),
    KILL_SWITCH: killSwitch,
    ANTHROPIC_API_KEY: secret(process.env.ANTHROPIC_API_KEY),
    LOG_LEVEL: process.env.LOG_LEVEL ?? (app.local ? "debug" : "warning"),
    BETTER_AUTH_SECRET: secret(process.env.BETTER_AUTH_SECRET),
    BETTER_AUTH_URL: authUrl,
    ...(process.env.GOOGLE_CLIENT_ID && {
      GOOGLE_CLIENT_ID: secret(process.env.GOOGLE_CLIENT_ID),
      GOOGLE_CLIENT_SECRET: secret(process.env.GOOGLE_CLIENT_SECRET),
    }),
    ...(!app.local &&
      process.env.RESEND_API_KEY &&
      process.env.RESEND_FROM_EMAIL && {
        RESEND_API_KEY: secret(process.env.RESEND_API_KEY),
        RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
      }),
    ...(process.env.TURNSTILE_SECRET_KEY && {
      TURNSTILE_SECRET_KEY: secret(process.env.TURNSTILE_SECRET_KEY),
    }),
    ...(process.env.TAVILY_API_KEY && {
      TAVILY_API_KEY: secret(process.env.TAVILY_API_KEY),
    }),
    ...(process.env.JINA_API_KEY && {
      JINA_API_KEY: secret(process.env.JINA_API_KEY),
    }),
    ...(process.env.USE_MOCK_AI && {
      USE_MOCK_AI: process.env.USE_MOCK_AI,
    }),
    USE_MOCK_IMAGES:
      process.env.USE_MOCK_IMAGES ?? (app.local ? "true" : "false"),
  },
})

// --- PR Preview Access (must be created before website to get AUD) ---

const prPreviewAccess = await (async () => {
  if (!process.env.PULL_REQUEST) {
    return null
  }

  const allowedEmails = process.env.ACCESS_ALLOWED_EMAILS

  if (!allowedEmails) {
    throw new Error(
      "ACCESS_ALLOWED_EMAILS is required for PR previews. Set it to a comma-separated list of allowed emails."
    )
  }

  const [{ authDomain }, accountSubdomain] = await Promise.all([
    getAccessOrganization(),
    getWorkersSubdomain(),
  ])

  const previewDomain = `${PROJECT_NAME}-website-pr-${process.env.PULL_REQUEST}.${accountSubdomain}.workers.dev`

  const accessApp = await AccessApplication("pr-preview-access", {
    name: `${PROJECT_NAME}-pr-${process.env.PULL_REQUEST}`,
    domain: previewDomain,
    sessionDuration: "24h",
  })

  const emailList = allowedEmails.split(",").map((email) => ({
    email: { email: email.trim() },
  }))

  await AccessPolicy("pr-preview-policy", {
    applicationId: accessApp.id,
    decision: "allow",
    include: emailList,
  })

  const productionUrl = CUSTOM_DOMAIN
    ? `https://${CUSTOM_DOMAIN}`
    : `https://${PROJECT_NAME}-website.${accountSubdomain}.workers.dev`

  return {
    aud: accessApp.aud,
    teamDomain: authDomain,
    previewDomain,
    productionUrl,
  }
})()

// --- Frontend ---

export const website = await TanStackStart("website", {
  cwd: "./apps/web",
  placement: { mode: "smart" },
  url: app.stage !== "prod" || !CUSTOM_DOMAIN,
  bindings: {
    backend,
    ...(prPreviewAccess && {
      CLOUDFLARE_ACCESS_TEAM_DOMAIN: prPreviewAccess.teamDomain,
      CLOUDFLARE_ACCESS_AUD: prPreviewAccess.aud,
      PRODUCTION_URL: prPreviewAccess.productionUrl,
    }),
  },
})

// --- Custom Domain ---

if (app.stage === "prod" && CUSTOM_DOMAIN) {
  await CustomDomain("custom-domain", {
    name: CUSTOM_DOMAIN,
    workerName: website.name,
    zoneId: required(process.env.CLOUDFLARE_ZONE_ID, "CLOUDFLARE_ZONE_ID"),
  })

  await RateLimitingRule("auth-rate-limit", {
    zoneId: required(process.env.CLOUDFLARE_ZONE_ID, "CLOUDFLARE_ZONE_ID"),
    description: "Auth endpoint rate limiting",
    expression: '(http.request.uri.path contains "/api/auth/")',
    action: "block",
    requestsPerPeriod: 5,
    period: 10,
    mitigationTimeout: 10,
  })
}

const deployedUrl =
  app.stage === "prod" && CUSTOM_DOMAIN
    ? `https://${CUSTOM_DOMAIN}`
    : website.url
console.log("Deployed:", deployedUrl)

// --- PR Preview Comment ---

if (
  process.env.PULL_REQUEST &&
  website.url &&
  process.env.GITHUB_REPOSITORY_OWNER &&
  process.env.GITHUB_REPOSITORY_NAME
) {
  await GitHubComment("pr-preview-comment", {
    owner: process.env.GITHUB_REPOSITORY_OWNER,
    repository: process.env.GITHUB_REPOSITORY_NAME,
    issueNumber: Number(process.env.PULL_REQUEST),
    body: `## Preview Deployed\n\n**URL:** ${website.url}\n\nCommit: ${process.env.GITHUB_SHA}`,
  })
}

// --- Local Dev ---

if (app.local && !process.env.CI) {
  Exec("DrizzleStudio", {
    command: "bun run db:studio",
    cwd: "./packages/backend",
    env: { DATABASE_URL: LOCAL_DB },
  })
}

await app.finalize()
