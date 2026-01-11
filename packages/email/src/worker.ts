import { WorkerEntrypoint } from "cloudflare:workers"
import MailChecker from "mailchecker"
import { render } from "./render"
import PasswordResetEmail from "./templates/password-reset"
import VerificationEmail from "./templates/verification"

/**
 * Email worker handles heavy operations that are infrequently used:
 * - Email rendering (react-dom/server ~500KB)
 * - Disposable email validation (mailchecker ~950KB)
 *
 * This keeps the main backend worker lean for the 99% of traffic
 * that doesn't need these operations.
 */

interface RenderProps {
  url: string
  name?: string
}

const TEMPLATES = {
  verification: VerificationEmail,
  "password-reset": PasswordResetEmail,
} as const

export type TemplateName = keyof typeof TEMPLATES

export default class EmailService extends WorkerEntrypoint {
  render(template: TemplateName, props: RenderProps): string {
    const Template = TEMPLATES[template]
    if (!Template) {
      throw new Error(`Unknown template: ${template}`)
    }
    return render(Template(props))
  }

  validate(email: string): boolean {
    return MailChecker.isValid(email)
  }

  override fetch(): Response {
    return new Response(
      "This worker uses RPC. Direct fetch is not supported.",
      {
        status: 400,
      }
    )
  }
}
