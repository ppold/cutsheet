# E2E Tests

Playwright tests for the Cutsheet web application, colocated with the app for type-safe route access.

## Commands

From repository root:
```bash
bun run test:e2e         # Run all tests
bun run test:e2e:ui      # Interactive mode
bun run test:e2e:debug   # Debug mode
```

## Structure

```
apps/web/e2e/
├── lib/
│   ├── fixtures.ts     # Extended test fixtures (goto)
│   └── routes.ts       # Type-safe URL builder
├── fixtures/
│   ├── test-avatar.png # Valid image for upload tests
│   └── invalid.txt     # Invalid file for rejection tests
├── tests/
│   ├── accessibility/  # a11y tests
│   ├── auth/           # Auth flow tests
│   ├── chat/           # Chat feature tests
│   └── settings/       # Settings tests
└── playwright.config.ts
```

## Imports

```typescript
import { expect } from "@playwright/test"
import { test } from "../lib/fixtures"
```

## Type-Safe Routes

Use `goto` fixture for compile-time validated navigation:

```typescript
// Static routes - typos caught at compile time
await goto({ to: "/" })
await goto({ to: "/settings" })

// Dynamic routes - params required
await goto({ to: "/chat/$id", params: { id: chatId } })

// With search params (append manually for untyped search)
await goto({ to: "/auth/sign-in" }, "?redirect=/")
```

## Available Fixtures

From `lib/fixtures.ts` (extends `@cutsheet/testing/fixtures`):
- `goto` — Type-safe navigation with hydration wait (wraps `buildUrl` + `gotoWithHydration`)

From `@cutsheet/testing/fixtures`:
- `gotoWithHydration` — Navigate and wait for React hydration (use `goto` instead)
- `createUser` — Create a user via API (returns user data only)
- `authenticate` — Create user and set session cookie
- `startNewChat` — Authenticate, navigate to home, and create a new chat

## Patterns

- Use `data-testid` for selectors
- Wait for hydration before interactions
- Use factories for test data
- One assertion focus per test
- Isolate tests (each test manages its own state)

## CI/CD

E2E tests run in GitHub Actions (`.github/workflows/e2e.yml`):

- Isolated staging environment per run (`e2e-${run_id}`)
- Database migrations applied before tests
- Automatic resource cleanup after completion
- Chromium + WebKit (mobile) browsers
