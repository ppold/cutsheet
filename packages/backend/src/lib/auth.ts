import { AUTH_MODEL_PREFIXES } from "@cutsheet/core/features/auth/auth.schema"
import { asUserId } from "@cutsheet/core/features/user/user.schema"
import { generateTypeId } from "@cutsheet/core/typeid"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError } from "better-auth/api"
import { captcha } from "better-auth/plugins"
import { emailHarmony } from "better-auth-harmony"
import type { NodePgDatabase } from "drizzle-orm/node-postgres"
import { account } from "#features/auth/account.table"
import { session } from "#features/auth/session.table"
import { user } from "#features/auth/user.table"
import { verification } from "#features/auth/verification.table"
import { softDeleteUser } from "#features/user/user.service"
import { hashPassword, verifyPassword } from "#lib/argon2"
import { createEmailService } from "#lib/email"
import type { EmailGuardStub } from "#lib/email-guard"
import { deleteImagesByPrefix } from "#lib/image-storage"
import { isKillSwitchEnabled, KILL_SWITCH_KEYS } from "#lib/kill-switch"
import { getLogger } from "#lib/logger"
import { passwordValidationMiddleware } from "#lib/password-validation"
import type { EmailWorker, WorkerEnv } from "../env"

const log = getLogger(["auth"])

interface AuthConfig {
  db: NodePgDatabase
  secret: string
  baseURL: string
  devMode?: boolean
  r2: WorkerEnv["R2"]
  argon2: Fetcher
  emailWorker: EmailWorker
  google?: {
    clientId: string
    clientSecret: string
  }
  email?: {
    apiKey: string
    fromEmail: string
  }
  turnstileSecret?: string
  emailGuard?: EmailGuardStub
  killSwitch?: KVNamespace
}

async function validateEmailViaWorker(
  emailWorker: EmailWorker,
  email: string
): Promise<boolean> {
  try {
    return await emailWorker.validate(email)
  } catch {
    return true
  }
}

async function checkEmailAllowed(
  config: AuthConfig,
  email: string,
  options?: { skipRateLimit?: boolean }
): Promise<void> {
  const isKilled = await isKillSwitchEnabled(
    config.killSwitch,
    KILL_SWITCH_KEYS.EMAIL
  )
  if (isKilled) {
    log.error("Email sending blocked by kill switch")
    throw new APIError("SERVICE_UNAVAILABLE", {
      message:
        "Email service is temporarily unavailable. Please try again later.",
    })
  }

  if (config.emailGuard) {
    const result = await config.emailGuard.checkEmail(email, options)
    if (!result.allowed) {
      log.warn("Email blocked: {email} {reason}", {
        email,
        reason: result.reason,
      })
      throw new APIError("TOO_MANY_REQUESTS", {
        message: result.reason ?? "Please wait before requesting another email",
      })
    }
  }
}

export function createAuth(config: AuthConfig) {
  const isDev = config.devMode ?? false
  const emailService = config.email
    ? createEmailService({
        ...config.email,
        emailWorker: config.emailWorker,
      })
    : undefined

  return betterAuth({
    database: drizzleAdapter(config.db, {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    baseURL: config.baseURL,
    secret: config.secret,
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: !isDev,
      password: {
        hash: (password) => hashPassword(config.argon2, password),
        verify: ({ password, hash }) =>
          verifyPassword(config.argon2, password, hash),
      },
      sendResetPassword: async ({ user, url }) => {
        if (isDev || !emailService) {
          log.info("Password Reset URL: {url}", { url })
          return
        }
        await checkEmailAllowed(config, user.email)
        await emailService.sendPasswordResetEmail(user.email, url, user.name)
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignIn: true,
      callbackURL: "/auth/verify-email",
      sendVerificationEmail: async ({ user: verifyUser, url }, request) => {
        if (isDev || !emailService) {
          log.info("[DEV] Verification URL: {url}", { url })
          return
        }
        const isInitialSignUp = request?.url?.includes("/sign-up")
        await checkEmailAllowed(config, verifyUser.email, {
          skipRateLimit: isInitialSignUp,
        })
        await emailService.sendVerificationEmail(
          verifyUser.email,
          url,
          verifyUser.name
        )
      },
    },
    socialProviders: {
      ...(config.google && {
        google: {
          clientId: config.google.clientId,
          clientSecret: config.google.clientSecret,
          prompt: "select_account",
        },
      }),
    },
    user: {
      additionalFields: {
        avatarHash: {
          type: "string",
          required: false,
          input: false,
          returned: true,
        },
        avatarPlaceholder: {
          type: "string",
          required: false,
          input: false,
          returned: true,
        },
        avatarOrigin: {
          type: "string",
          required: false,
          input: false,
          returned: true,
        },
      },
      deleteUser: {
        enabled: true,
      },
    },
    databaseHooks: {
      user: {
        delete: {
          before: async (userData) => {
            const userId = asUserId(userData.id)
            await softDeleteUser(config.db, userId)
            if (config.r2) {
              await deleteImagesByPrefix(
                { R2: config.r2 },
                `avatars/${userId}/`
              )
            }
            return false
          },
        },
      },
    },
    advanced: {
      database: {
        generateId: ({ model }) => {
          const prefix =
            AUTH_MODEL_PREFIXES[model as keyof typeof AUTH_MODEL_PREFIXES]
          if (!prefix) {
            throw new Error(`Unknown auth model: ${model}`)
          }
          return generateTypeId(prefix)
        },
      },
    },
    hooks: {
      before: passwordValidationMiddleware,
    },
    plugins: [
      emailHarmony({
        validator: (email: string) =>
          validateEmailViaWorker(config.emailWorker, email),
      }),
      ...(config.turnstileSecret
        ? [
            captcha({
              provider: "cloudflare-turnstile",
              secretKey: config.turnstileSecret,
              endpoints: [
                "/sign-up/email",
                "/forget-password",
                "/request-password-reset",
                "/send-verification-email",
              ],
            }),
          ]
        : []),
    ],
  })
}

export type Auth = Awaited<ReturnType<typeof createAuth>>
