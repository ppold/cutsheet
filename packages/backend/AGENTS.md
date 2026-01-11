# Backend

oRPC application on Cloudflare Workers.

## Commands

```bash
bun run dev                     # Dev server (from root, runs all packages)
bun run db:generate             # Generate migration (from root)
bun run --cwd packages/backend db:push  # Apply to dev DB
bun run test:backend            # Unit tests (from root)
bun run --cwd packages/backend test     # Unit tests (direct)
```

## Adding a Feature

1. **Schema** (`packages/core`): `{name}.schema.ts` — Zod schemas
2. **Contract** (`packages/core`): `{name}.contract.ts` — oRPC routes
3. **Table**: `{name}.table.ts` — Drizzle schema
4. **Service**: `{name}.service.ts` — Business logic
5. **Router**: `{name}.router.ts` — Implement contract
6. **Register**: Import router in `worker.ts`, add to `os.router({ ... })`

## Patterns

| Pattern | Example File |
|---------|--------------|
| Contract | `@cutsheet/core/features/chat/chat.contract.ts` |
| Router | `features/chat/chat.router.ts` |
| Service | `features/chat/chat.service.ts` |
| Table | `features/chat/chat.table.ts` |
| Agent | `features/chat/chat.agent.ts` |
| Streaming | `features/message/message-stream.service.ts` |
| Workflow | `features/title/title-generation.workflow.ts` |
| PubSub | `features/pubsub/pubsub.router.ts` |
| Feedback | `features/message/message-feedback.service.ts` |
| User hooks | `features/user/user.service.ts` |
| Health | `features/health/health.router.ts` |

## Auth

Better Auth handles authentication. Auth tables are library-managed.

| File | Purpose |
|------|---------|
| `lib/auth.ts` | Better Auth configuration |
| `lib/auth-middleware.ts` | `requireAuth()` middleware |
| `features/auth/*.table.ts` | Auth tables (library-managed) |
| `features/user/user.service.ts` | User deletion hooks |

Router middleware pattern:
```typescript
const authMiddleware = os.middleware(async ({ context, next }) =>
  next({ context: await requireAuth(context) })
)
const authenticated = os.use(authMiddleware)
```

## Lib Utilities

| File | Purpose |
|------|---------|
| `lib/ai.ts` | AI SDK config, `createModel()`, `generateTitle()` |
| `lib/argon2.ts` | Argon2 password hashing wrapper |
| `lib/auth.ts` | Better Auth configuration |
| `lib/auth-middleware.ts` | `requireAuth()` middleware |
| `lib/compaction.ts` | Message context compaction for long conversations |
| `lib/context.ts` | Request context types (`BaseContext`, `Context`) |
| `lib/db.ts` | Database connection factory |
| `lib/doom-loop.ts` | Infinite tool loop detection |
| `lib/email.ts` | Resend email service factory |
| `lib/email-guard.ts` | Email guard: circuit breaker + per-email rate limiting |
| `lib/errors.ts` | `unauthorized()` helper |
| `lib/images.ts` | Cloudflare Images service wrapper |
| `lib/image-storage.ts` | R2 storage operations |
| `lib/image-transform.ts` | Image transformation utilities |
| `lib/image-validation.ts` | File type/size validation |
| `lib/kill-switch.ts` | Feature flags for emergency shutdowns |
| `lib/logger.ts` | LogTape JSON logger setup |
| `lib/password.ts` | Password hashing utilities |
| `lib/password-validation.ts` | Password strength rules |
| `lib/require-found.ts` | `requireFound()` null-check helper |
| `lib/tavily.ts` | Tavily web search client factory |
| `lib/tools/` | AI tool definitions (`web-search.tool.ts`, `web-fetch.tool.ts`) |

## Error Handling

| Helper | Purpose |
|--------|---------|
| `requireFound(result, errors)` | Throws NOT_FOUND if result is null |
| `errors.NOT_FOUND()` | Structured error from contract |
| `errors.VALIDATION_ERROR()` | Input validation errors |

```typescript
const chat = await getChatById(db, chatId)
requireFound(chat, errors) // Throws if null
```

## Streaming

For real-time AI responses, see `features/chat/chat.agent.ts` which uses the Cloudflare AI Chat Agent with Vercel AI SDK's `streamText`.

## Service Naming

Entity-prefixed functions (enables grep-based discovery):
- `createChat`, `getChatById`, `listChatsByUserId`
- `createMessage`, `listMessagesByChatId`

## Path Aliases

| Alias | Path |
|-------|------|
| `#features/` | `src/features/` |
| `#lib/` | `src/lib/` |
| `#db/` | `src/db/` |

## Database

- Drizzle ORM + Neon PostgreSQL
- Shared columns: `db/columns.ts`
- Cursor pagination: `db/cursors.ts`
- Relation definitions: `db/relations.ts`
- TypeID for identifiers

### Database Helpers

`db/helpers.ts` provides typed utilities:

| Helper | Purpose |
|--------|---------|
| `insertRow(db, table, data)` | Insert with returning |
| `updateRow(db, table, id, data)` | Update by ID |
| `selectRow(db, table, id)` | Select by ID |
| `softDeleteRow(db, table, id)` | Soft delete with timestamp |

## Testing

| Type | Location | Suffix |
|------|----------|--------|
| Unit | Sibling to source file | `.test.ts` |
| Integration | `test/integration/{feature}/` | `.integration.test.ts` |

Unit tests are colocated with source files:
```
src/db/cursors.ts
src/db/cursors.test.ts
```

Integration tests are organized by feature:
```
test/integration/health/health.integration.test.ts
test/integration/chat/chat-crud.integration.test.ts
test/integration/avatar/avatar.integration.test.ts
```

### Test Client

`test/client.ts` provides authenticated testing:

```typescript
import { createAuthenticatedClient } from "../../test/client"

const { client, userId, cleanup } = await createAuthenticatedClient(app)
// ... run tests
await cleanup()
```

## Error Response Guidelines

Consistent error responses enable the frontend to display user-friendly messages and handle errors gracefully.

### Structured Errors

Use contract-defined error schemas for type-safe error handling:

```typescript
// In router - use requireFound for null checks
import { requireFound } from "#lib/require-found"

const chat = await getChatById(db, chatId)
requireFound(chat, errors)  // Throws NOT_FOUND if null

// Custom error with message
if (!isValid) {
  throw errors.VALIDATION_ERROR({ message: "Invalid input provided" })
}
```

### Error Message Conventions

- **User-friendly**: Messages are shown in frontend toasts, keep them readable
- **Sentence case**: Use `"Chat not found"` not `"CHAT_NOT_FOUND"`
- **Actionable**: Include context when helpful (`"Email already in use"`)
- **No technical details**: Hide stack traces and internal errors from users

```typescript
// Good: User-friendly message
throw errors.NOT_FOUND({ message: "Chat not found" })

// Bad: Technical message
throw errors.NOT_FOUND({ message: "SELECT * FROM chats WHERE id = ? returned 0 rows" })
```

### Standard Error Types

| Error | HTTP Status | When to Use |
|-------|-------------|-------------|
| `NOT_FOUND` | 404 | Resource doesn't exist or user lacks access |
| `VALIDATION_ERROR` | 400 | Input validation failures |
| `UNAUTHORIZED` | 401 | Missing or invalid authentication |
| `FORBIDDEN` | 403 | Authenticated but lacks permission |

### Error-to-Toast Mapping

Frontend displays errors using these patterns:

| Backend Error | Frontend Display |
|---------------|------------------|
| `NOT_FOUND` | `toast.error("Chat not found")` |
| `VALIDATION_ERROR` | Form field error or `toast.error()` |
| `UNAUTHORIZED` | Redirect to sign-in |
| Network error | `toast.error("Failed to [action]")` |

### Rate Limiting

Include `X-Retry-After` header for 429 responses:

```typescript
// Rate limit exceeded response
return new Response("Too many requests", {
  status: 429,
  headers: {
    "X-Retry-After": "60",  // Seconds until retry allowed
  },
})
```

Frontend reads this header to display retry timing in error messages.
