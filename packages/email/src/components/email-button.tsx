import { Button } from "@react-email/button"
import { Section } from "@react-email/section"
import type { ReactNode } from "react"
import { EMAIL_CONFIG } from "./email-config"

interface EmailButtonProps {
  href: string
  children: ReactNode
}

export function EmailButton({ href, children }: EmailButtonProps) {
  const { colors, button } = EMAIL_CONFIG

  return (
    <Section style={{ margin: "32px 0", textAlign: "center" }}>
      <Button
        href={href}
        style={{
          backgroundColor: colors.brand,
          borderRadius: button.borderRadius,
          color: "#ffffff",
          display: "inline-block",
          padding: button.padding,
          textAlign: "center",
          textDecoration: "none",
        }}
      >
        {children}
      </Button>
    </Section>
  )
}
