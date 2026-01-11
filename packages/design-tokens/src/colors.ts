/**
 * Brand Colors
 *
 * Source of truth for color values used across web and email.
 * Values are in hex format for email compatibility.
 *
 * Web app uses these as base values and generates OKLCH variants
 * with dark mode support in apps/web/src/tokens.css.
 */
export const COLORS = {
  /** Brand color - primary actions, links */
  brand: "#c4003a",

  /** Main text color (dark gray, not pure black for better readability) */
  foreground: "#262626",

  /** Background color (off-white to prevent Apple Mail auto-inversion) */
  background: "#fefefe",

  /** Muted/secondary text (WCAG AA compliant: 4.5:1 on white) */
  foregroundMuted: "#737373",

  /** Border color (subtle gray) */
  border: "#eaeaea",

  /** Dark mode colors */
  dark: {
    foreground: "#e0e0e0",
    background: "#1a1a1a",
    foregroundMuted: "#a3a3a3",
    border: "#333333",
  },
} as const
