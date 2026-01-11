# Email Package

Email templates using @react-email/components.

## Commands

```bash
bun run email:preview    # Preview templates in browser
```

## Structure

| Location | Purpose |
|----------|---------|
| `src/components/` | Reusable email components (includes dark mode support) |
| `src/templates/` | Email templates |

### Components

| Component | Purpose |
|-----------|---------|
| `email-layout.tsx` | Base layout wrapper |
| `email-button.tsx` | Styled CTA button |
| `email-text.tsx` | Typography component |

### Templates

| Template | Purpose |
|----------|---------|
| `verification.tsx` | Email verification link |
| `password-reset.tsx` | Password reset link |

## Importing

```typescript
import { VerificationEmail } from "@cutsheet/email/templates/verification"
import { PasswordResetEmail } from "@cutsheet/email/templates/password-reset"
```

## Adding Templates

1. Create template in `src/templates/{name}.tsx`
2. Use components from `src/components/`
3. Export from `package.json` exports field
4. Import via `@cutsheet/email/templates/{name}`
