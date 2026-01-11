import { APIError, createAuthMiddleware } from "better-auth/api"
import { getLogger } from "#lib/logger"

const log = getLogger(["auth", "password-validation"])

const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 128

// Cloudflare WAF Exposed-Credential-Check header values
// https://developers.cloudflare.com/waf/detections/leaked-credentials/
//
// Value 4 (password leaked): Free tier
// Value 1 (username+password combo leaked): Zone Pro ($20/month)
const EXPOSED_CREDENTIAL_COMBO = 1
const EXPOSED_CREDENTIAL_PASSWORD = 4

function checkExposedCredentialHeader(request: Request): {
  isExposed: boolean
  isCombo: boolean
} {
  const header = request.headers.get("Exposed-Credential-Check")
  if (!header) {
    return { isExposed: false, isCombo: false }
  }

  const value = Number.parseInt(header, 10)
  if (Number.isNaN(value)) {
    return { isExposed: false, isCombo: false }
  }

  return {
    isExposed:
      value === EXPOSED_CREDENTIAL_COMBO ||
      value === EXPOSED_CREDENTIAL_PASSWORD,
    isCombo: value === EXPOSED_CREDENTIAL_COMBO,
  }
}

export const passwordValidationMiddleware = createAuthMiddleware(
  // biome-ignore lint/suspicious/useAwait: createAuthMiddleware requires async function signature
  async (ctx) => {
    const validationPaths = [
      "/sign-up/email",
      "/reset-password",
      "/change-password",
    ]

    if (!validationPaths.some((p) => ctx.path === p)) {
      return
    }

    const body = ctx.body as Record<string, unknown> | undefined
    const password = (body?.password || body?.newPassword) as string | undefined

    if (!password) {
      return
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new APIError("BAD_REQUEST", {
        message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      })
    }

    if (password.length > MAX_PASSWORD_LENGTH) {
      throw new APIError("BAD_REQUEST", {
        message: `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters`,
      })
    }

    const headerValue = ctx.request?.headers.get("Exposed-Credential-Check")
    log.info`Leaked credential check: path=${ctx.path} header=${headerValue ?? "not present"}`

    const { isExposed, isCombo } = ctx.request
      ? checkExposedCredentialHeader(ctx.request)
      : { isExposed: false, isCombo: false }

    if (isExposed) {
      const message = isCombo
        ? "This email and password combination was found in a data breach. Please choose a different password."
        : "This password has appeared in data breaches and cannot be used"

      throw new APIError("BAD_REQUEST", { message })
    }
  }
)
