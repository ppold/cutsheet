import type { EmailWorker } from "../env"

interface EmailConfig {
  apiKey: string
  fromEmail: string
  emailWorker: EmailWorker
}

interface ResendEmailPayload {
  from: string
  to: string
  subject: string
  html: string
}

interface ResendErrorResponse {
  statusCode: number
  message: string
  name: string
}

async function sendEmail(apiKey: string, payload: ResendEmailPayload) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const error = (await response.json()) as ResendErrorResponse
    throw new Error(`Failed to send email: ${error.message}`)
  }
}

export function createEmailService(config: EmailConfig) {
  return {
    async sendVerificationEmail(email: string, url: string, name?: string) {
      const html = await config.emailWorker.render("verification", {
        url,
        name,
      })

      await sendEmail(config.apiKey, {
        from: config.fromEmail,
        to: email,
        subject: "Verify your email address",
        html,
      })
    },

    async sendPasswordResetEmail(email: string, url: string, name?: string) {
      const html = await config.emailWorker.render("password-reset", {
        url,
        name,
      })

      await sendEmail(config.apiKey, {
        from: config.fromEmail,
        to: email,
        subject: "Reset your password",
        html,
      })
    },
  }
}

export type EmailService = ReturnType<typeof createEmailService>
