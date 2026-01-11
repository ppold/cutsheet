import { COLORS } from "@cutsheet/design-tokens/colors"
import { SPACING } from "@cutsheet/design-tokens/spacing"
import { TYPOGRAPHY } from "@cutsheet/design-tokens/typography"

export const EMAIL_CONFIG = {
  brandName: "Cutsheet",
  colors: COLORS,
  container: SPACING.container,
  typography: TYPOGRAPHY,
  button: SPACING.button,
} as const
