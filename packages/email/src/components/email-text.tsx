import { Text } from "@react-email/text"
import type { ReactNode } from "react"
import { EMAIL_CONFIG } from "./email-config"

interface EmailTextProps {
  children: ReactNode
}

export function EmailText({ children }: EmailTextProps) {
  const { colors, typography } = EMAIL_CONFIG

  return (
    <Text
      className="email-text"
      style={{
        fontSize: typography.fontSize.body,
        color: colors.foreground,
        lineHeight: typography.lineHeight.body,
      }}
    >
      {children}
    </Text>
  )
}
