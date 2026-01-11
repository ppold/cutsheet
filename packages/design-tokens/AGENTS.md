# Design Tokens Package

Shared design system values used across web and email packages.

## Structure

| Location | Purpose |
|----------|---------|
| `src/colors.ts` | Brand colors (hex format for email compatibility) |
| `src/typography.ts` | Font families, sizes, line heights |
| `src/spacing.ts` | Spacing scale, component dimensions |

## Usage

### Email Templates

```typescript
import { COLORS } from "@cutsheet/design-tokens/colors"
import { TYPOGRAPHY } from "@cutsheet/design-tokens/typography"

const emailStyles = {
  color: COLORS.foreground,
  fontFamily: TYPOGRAPHY.fontFamily,
}
```

### Web App

Web app continues using CSS variables in `apps/web/src/tokens.css` for advanced features (OKLCH, dark mode). These tokens serve as the shared baseline that both derive from.

## Importing

```typescript
import { COLORS } from "@cutsheet/design-tokens/colors"
import { TYPOGRAPHY } from "@cutsheet/design-tokens/typography"
import { SPACING } from "@cutsheet/design-tokens/spacing"
```

## Token Format

Tokens are exported as static hex/numeric values for maximum compatibility with email clients (no CSS variables, no color functions).
