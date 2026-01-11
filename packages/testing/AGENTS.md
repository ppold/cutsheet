# Testing Package

Shared test utilities for the monorepo. Use explicit exports from `package.json`.

## Importing

```typescript
import { userFactory } from "@cutsheet/testing/user"
import { seedUser, seedUserWithSession } from "@cutsheet/testing/seed"
import { test } from "@cutsheet/testing/fixtures"
```

## Structure

| Export | Purpose |
|--------|---------|
| `user` | Fishery user factory with faker.js data generation |
| `seed` | API-based user seeding for tests |
| `fixtures` | Playwright fixtures for E2E tests |

## Playwright Fixtures

| Fixture | Returns | Purpose |
|---------|---------|---------|
| `gotoWithHydration` | — | Navigate and wait for React hydration |
| `createUser` | `{ user, password }` | Create user via API (data only) |
| `authenticate` | `{ user, password }` | Create user + set session cookie |
| `startNewChat` | `{ user, chatId }` | Auth + navigate + create chat |

## Backend Test Client

For integration tests, use the client in `packages/backend/test/client.ts`:

```typescript
import { createAuthenticatedClient } from "../../test/client"

const { client, userId, cleanup } = await createAuthenticatedClient(app)
// ... run tests
await cleanup()
```

| Helper | Purpose |
|--------|---------|
| `createTestClient(app)` | Basic oRPC client |
| `createAuthenticatedClient(app)` | Client with session cookie |
| `uploadAvatar(client, file)` | FormData file upload |
| `createTestPng()` | Generate test image |

## Adding Exports

1. Create file in `src/`
2. Add explicit export to `package.json` exports field
3. Import using `@cutsheet/testing/{name}` pattern
