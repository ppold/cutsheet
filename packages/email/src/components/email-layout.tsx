import { Body } from "@react-email/body"
import { Container } from "@react-email/container"
import { Head } from "@react-email/head"
import { Heading } from "@react-email/heading"
import { Hr } from "@react-email/hr"
import { Html } from "@react-email/html"
import { Preview } from "@react-email/preview"
import { Section } from "@react-email/section"
import { Text } from "@react-email/text"
import type { ReactNode } from "react"
import { EMAIL_CONFIG } from "./email-config"

interface EmailLayoutProps {
  preview: string
  heading: ReactNode
  children: ReactNode
  footer: string
}

export function EmailLayout({
  preview,
  heading,
  children,
  footer,
}: EmailLayoutProps) {
  const { brandName, colors, container, typography } = EMAIL_CONFIG

  return (
    <Html>
      <Head>
        <meta content="light dark" name="color-scheme" />
        <meta content="light dark" name="supported-color-schemes" />
        <style>{`
          :root {
            color-scheme: light dark;
          }
          
          /* Apple Mail, iOS, Outlook Mac, Samsung (~48% market share) */
          @media (prefers-color-scheme: dark) {
            .email-body { background-color: ${colors.dark.background} !important; }
            .email-container { 
              background-color: ${colors.dark.background} !important;
              border-color: ${colors.dark.border} !important;
            }
            .email-text, .email-heading { color: ${colors.dark.foreground} !important; }
            .email-text-muted { color: ${colors.dark.foregroundMuted} !important; }
            .email-hr { border-color: ${colors.dark.border} !important; }
          }
          
          /* Outlook.com, Outlook Android (uses data-ogsc attribute) */
          [data-ogsc] .email-body { background-color: ${colors.dark.background} !important; }
          [data-ogsc] .email-container {
            background-color: ${colors.dark.background} !important;
            border-color: ${colors.dark.border} !important;
          }
          [data-ogsc] .email-text,
          [data-ogsc] .email-heading { color: ${colors.dark.foreground} !important; }
          [data-ogsc] .email-text-muted { color: ${colors.dark.foregroundMuted} !important; }
          [data-ogsc] .email-hr { border-color: ${colors.dark.border} !important; }
        `}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body
        className="email-body"
        style={{
          margin: "auto",
          backgroundColor: colors.background,
          fontFamily: typography.fontFamily,
        }}
      >
        <Container
          className="email-container"
          style={{
            margin: container.margin,
            width: "100%",
            maxWidth: container.width,
            borderRadius: container.borderRadius,
            border: `${container.borderWidth} solid ${colors.border}`,
            padding: container.padding,
            backgroundColor: colors.background,
          }}
        >
          <Section style={{ marginTop: "32px" }}>
            <Heading
              className="email-heading"
              style={{
                margin: 0,
                padding: 0,
                textAlign: "center",
                fontWeight: "bold",
                fontSize: typography.fontSize.heading,
                color: colors.brand,
              }}
            >
              {brandName}
            </Heading>
          </Section>
          <Heading
            className="email-heading"
            style={{
              margin: "30px 0",
              padding: 0,
              textAlign: "center",
              fontWeight: "normal",
              fontSize: typography.fontSize.heading,
              color: colors.foreground,
            }}
          >
            {heading}
          </Heading>
          {children}
          <Hr
            className="email-hr"
            style={{
              margin: "26px 0",
              width: "100%",
              border: `${container.borderWidth} solid ${colors.border}`,
            }}
          />
          <Text
            className="email-text-muted"
            style={{
              color: colors.foregroundMuted,
              fontSize: typography.fontSize.footer,
              lineHeight: typography.lineHeight.body,
            }}
          >
            {footer}
          </Text>
        </Container>
      </Body>
    </Html>
  )
}
