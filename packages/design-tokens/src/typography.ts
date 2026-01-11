/**
 * Typography System
 *
 * Font families, sizes, and line heights shared across web and email.
 */
export const TYPOGRAPHY = {
  /** System font stack optimized for all platforms */
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",

  fontSize: {
    /** Body text (email/web) */
    body: "14px",

    /** Headings (email/web) */
    heading: "24px",

    /** Fine print/footer text */
    footer: "12px",
  },

  lineHeight: {
    /** Body text line height for readability */
    body: "24px",
  },
} as const
