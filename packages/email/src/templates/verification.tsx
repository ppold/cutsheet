import { EmailButton } from "../components/email-button"
import { EMAIL_CONFIG } from "../components/email-config"
import { EmailLayout } from "../components/email-layout"
import { EmailText } from "../components/email-text"

interface VerificationEmailProps {
  url: string
  name?: string
}

export const previewProps = {
  url: "https://example.com/verify?token=abc123",
  name: "Bruce",
} satisfies VerificationEmailProps

export default function VerificationEmail({
  url,
  name,
}: VerificationEmailProps) {
  const { brandName } = EMAIL_CONFIG

  return (
    <EmailLayout
      footer={`If you didn't create an account with ${brandName}, you can safely ignore this email. If you are concerned about your account's safety, please reply to this email to get in touch with us.`}
      heading={
        <>
          Verify your <strong>email address</strong>
        </>
      }
      preview={`Verify your email address for ${brandName}`}
    >
      <EmailText>Hello{name ? ` ${name}` : ""},</EmailText>
      <EmailText>
        Thanks for signing up for <strong>{brandName}</strong>. Please verify
        your email address by clicking the button below.
      </EmailText>
      <EmailButton href={url}>Verify Email</EmailButton>
    </EmailLayout>
  )
}
