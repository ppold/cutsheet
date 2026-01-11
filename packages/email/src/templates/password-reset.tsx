import { EmailButton } from "../components/email-button"
import { EMAIL_CONFIG } from "../components/email-config"
import { EmailLayout } from "../components/email-layout"
import { EmailText } from "../components/email-text"

interface PasswordResetEmailProps {
  url: string
  name?: string
}

export const previewProps = {
  url: "https://example.com/reset-password?token=abc123",
  name: "Bruce",
} satisfies PasswordResetEmailProps

export default function PasswordResetEmail({
  url,
  name,
}: PasswordResetEmailProps) {
  const { brandName } = EMAIL_CONFIG

  return (
    <EmailLayout
      footer={`This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email — your password will remain unchanged. If you are concerned about your account's safety, please reply to this email to get in touch with us.`}
      heading={
        <>
          Reset your <strong>password</strong>
        </>
      }
      preview={`Reset your password for ${brandName}`}
    >
      <EmailText>Hello{name ? ` ${name}` : ""},</EmailText>
      <EmailText>
        We received a request to reset the password for your{" "}
        <strong>{brandName}</strong> account. Click the button below to choose a
        new password.
      </EmailText>
      <EmailButton href={url}>Reset Password</EmailButton>
    </EmailLayout>
  )
}
