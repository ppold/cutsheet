# Project Conventions

This document defines the coding conventions and patterns used throughout this codebase. Following these conventions ensures consistency, improves fuzzy-finding in IDEs, and makes the codebase navigable at scale.

---

## File Naming

### Why We Use Entity Prefixes

This project uses the `{entity}.{type}.ts` naming pattern in feature directories. This is a deliberate choice optimized for:

1. **Fuzzy finding at scale** - Typing `chatrou` instantly finds `chat.router.ts`, even with 50+ features
2. **Scannable PR diffs** - Changed files list shows intent immediately
3. **Readable tabs** - `chat.service.ts` is clearer than `service.ts (chat)`
4. **Direct imports work cleanly** - Each file imports exactly what it needs

### Feature Modules (`packages/*/src/features/`)

Use `{entity}.{type}.ts` pattern:

```
features/
  chat/
    chat.router.ts        # Route handlers
    chat.service.ts       # Business logic
    chat.table.ts         # Drizzle table schema
  message/
    message.table.ts      # Primary entity table
    message-part.table.ts # Sub-entity table (hyphenated)
    message.service.ts    # Primary service
    message-stream.service.ts  # Specialized service (compound entity)
    message.mapper.ts     # Data transformation
  auth/
    user.table.ts         # Entity within feature
    session.table.ts      # Entity within feature
    account.table.ts      # Entity within feature
```

**File Types:**

| Suffix | Purpose | Package |
|--------|---------|---------|
| `.router.ts` | oRPC route handlers | backend |
| `.service.ts` | Business logic | backend |
| `.table.ts` | Drizzle table definitions | backend |
| `.mapper.ts` | Data transformation (DB ↔ API) | backend |
| `.workflow.ts` | Multi-step async operations (e.g., AI generation) | backend |
| `.agent.ts` | AI agent class definitions | backend |
| `.contract.ts` | oRPC API contracts | core |
| `.schema.ts` | Zod validation schemas | core |
| `.config.ts` | Feature configuration constants | core |

**Entity Naming Rules:**

1. **Primary entity = folder name**: `chat/chat.service.ts`
2. **Sub-entities use hyphens**: `message/message-part.table.ts`, `message/message-feedback.table.ts`
3. **Specialized/compound entities use hyphens**: `message/message-stream.service.ts`
4. **Multiple entities in one feature**: `auth/user.table.ts`, `auth/session.table.ts`
5. **Multiple specialized services**: Complex features may have multiple services (see avatar example below)

**External Library Integrations:**

Some features integrate with external libraries and don't follow the full pattern:

| Feature | Library | What We Define |
|---------|---------|----------------|
| Auth | Better Auth | Only tables (`*.table.ts`) — library handles routing |
| User | Better Auth | Service for hooks, no router — managed through auth |

### Test Files

Test files use suffixes to indicate test type:

| Pattern | Purpose | Location |
|---------|---------|----------|
| `.test.ts` | Unit tests | Colocated with source file |
| `.integration.test.ts` | Integration tests | `test/integration/{feature}/` |
| `.e2e.ts` | E2E tests | `e2e/tests/{category}/` |

### Shared Utilities (`lib/`, `db/`, `shared/`)

Use descriptive purpose-based names:

```
lib/
  auth.ts            # Auth configuration
  auth-middleware.ts # Compound name with hyphen
  logger.ts          # Logger setup

db/
  helpers.ts      # DB utility functions
  cursors.ts      # Cursor-based pagination
  relations.ts    # Drizzle relation definitions

shared/
  api.schema.ts       # Shared API schemas
  pagination.schema.ts # Pagination types
```

### Frontend Routes (`apps/web/src/routes/`)

Follow TanStack Router conventions:

```
routes/
  __root.tsx          # Root layout (providers, global styles)
  index.tsx           # Home page (/)
  api.$.ts            # API route handler (catch-all)
  auth.tsx            # Auth layout (wraps auth pages)
  auth/
    sign-in.tsx       # Sign in page
    sign-up.tsx       # Sign up page
    forgot-password.tsx
    verify-email.tsx
    reset-password.tsx
    check-email.tsx   # Post-signup email check prompt
  _authenticated.tsx  # Authenticated layout
  _authenticated/
    chat.$id.tsx      # Dynamic chat route
    chat.new.tsx      # New chat route
    settings.tsx      # Settings page
    -chat/            # Co-located files (- prefix, entity-prefixed names)
      chat.hooks.ts   # Route-specific hooks
      chat.input.tsx  # Route-specific components
      chat.message.tsx
      chat.view.tsx
    -settings/        # Settings co-located files
      profile-section.tsx
      security-section.tsx
      sessions-section.tsx
```

### Frontend Other (`apps/web/src/`)

```
lib/
  api-client.ts       # Typed oRPC client
  auth-client.ts      # Better Auth client
  sidebar-context.tsx # React context provider (-context suffix)
  utils.ts            # General utilities (cn() for class merging)
  theme.tsx           # Theme provider
  avatar.ts           # Avatar URL utilities
  constants.ts        # App constants
  time-groups.ts      # Chat time grouping utilities
  pending-message.ts  # Pending message state handling
  client-logger.ts    # Frontend logging utility
  *-stub.ts/tsx       # SSR-compatible stubs for client-only libraries

hooks/
  use-keyboard-shortcuts.ts  # React hook naming: use-{name}.ts
  use-channel.ts             # WebSocket channel subscription
  use-swipe-hint.ts          # Mobile swipe gesture hints

types/
  better-auth.d.ts    # Type declaration files (.d.ts)

env.d.ts              # Cloudflare Workers type declarations
```

### Frontend Components (`apps/web/src/components/`)

Use kebab-case for both folders and files:

```
components/
  ui/                 # Shared UI primitives
    button.tsx
    input.tsx
    dropdown-menu.tsx
  layout/
    app-header.tsx
    sidebar.tsx
  auth/
    user-menu.tsx
```

---

## Import Patterns

### Direct Imports

Import directly from source files (avoids circular dependencies, enables tree-shaking):

```typescript
import { chatRouter } from "#features/chat/chat.router"
import { Chat } from "@cutsheet/core/features/chat/chat.schema"
```

### Path Aliases

Path aliases use Node.js [subpath imports](https://nodejs.org/api/packages.html#subpath-imports) configured in each package's `package.json` `imports` field.

**Backend (`packages/backend`):**
```typescript
import { something } from "#features/chat/chat.service"  // → src/features/
import { helper } from "#db/helpers"                      // → src/db/
import { auth } from "#lib/auth"                          // → src/lib/
```

**Frontend (`apps/web`):**
```typescript
import { Button } from "#components/ui/button"           // → src/components/
import { useSession } from "#lib/auth-client"            // → src/lib/
import { useKeyboardShortcuts } from "#hooks/use-keyboard-shortcuts"
import { useNewChat } from "#routes/_authenticated/-chat/chat.hooks"
```

**Core (`packages/core`):**

Core uses workspace imports (no `#` aliases):
```typescript
import { Chat } from "@cutsheet/core/features/chat/chat.schema"
import { notFoundErrors } from "@cutsheet/core/shared/api.schema"
```

### Import Organization

Imports should be organized in this order (ultracite handles this automatically):

1. External packages (`import { z } from "zod"`)
2. Workspace packages (`import { Chat } from "@cutsheet/core/..."`)
3. Path aliases (`import { auth } from "#lib/auth"`)
4. Relative imports (`import { helper } from "./helper"`)

### Function Naming

Service functions use **verb-first naming** — the file name provides entity context, so functions focus on the action:

```typescript
// chat.service.ts - entity is "chat"
import { createChat, updateChat, listChats, getChatById } from "./chat.service"

// message.service.ts - entity is "message"  
import { createMessage, listMessagesByChatId, getMessageById } from "./message.service"
```

**Core Patterns:**

| Pattern | Example | When to Use |
|---------|---------|-------------|
| `verb{Entity}` | `createChat`, `updateMessage` | Standard CRUD operations |
| `verb{Entity}By{Scope}` | `getChatById`, `listMessagesByChatId` | Scoped queries |
| `verb{Entity}With{Related}` | `getChatWithMessages` | Eager loading |
| `action{Entity}` | `toggleChatStar`, `softDeleteUser` | Domain-specific actions |
| `db{Verb}{Entity}` | `dbUpdateChatTitle` | Low-level DB ops (bypasses Context/auth) |

**Special Prefixes:**

| Prefix | Purpose | Example |
|--------|---------|---------|
| `db` | Raw database operation, no auth/Context | `dbUpdateChatTitle` |
| `is` | Type guard (returns boolean) | `isTextPart`, `isReasoningPart` |
| `generate` | ID/value generation | `generateChatId`, `generateAvatarHash` |
| `validate` | Validation (throws on failure) | `validateAvatarFile` |

**Descriptive Suffixes:**

Suffixes describe variants when multiple versions of an operation exist:

| Suffix | Meaning | Example |
|--------|---------|---------|
| `ById` | Single item by primary key | `getChatById` |
| `By{Parent}Id` | Items by foreign key | `listMessagesByChatId` |
| `With{Related}` | Includes related data | `getChatWithMessages` |
| `WithAuthZ` | Includes authorization check | `listByMeetingWithAuthZ` |
| `Batch` | Operates on multiple items | `getByLatestZoomIdBatch` |
| `From{Source}` | Transforms from external format | `upsertFromZoomParticipant` |

**Mapper/Transformer Functions:**

Use `{source}To{target}` pattern for data transformation:

```typescript
// message.mapper.ts
export function dbMessageToUIMessage(...)  // DB row → API response
export function partsToDbParts(...)        // API input → DB format
```

**Why verb-first?** The file name already provides entity context (`chat.service.ts`). Function names focus on the action. When reading `listMessagesByChatId`, the action (`list`) and scope (`ByChatId`) are immediately clear.

---

## Adding New Features

When adding a new feature, create this structure:

### Backend Feature

```bash
packages/backend/src/features/{feature}/
  {feature}.router.ts    # Required: Route handlers
  {feature}.service.ts   # Required: Business logic
  {feature}.table.ts     # If feature has DB persistence
```

### Core Feature

```bash
packages/core/src/features/{feature}/
  {feature}.contract.ts  # Required: API contract
  {feature}.schema.ts    # Required: Validation schemas
```

### Example: Feature with multiple specialized services

```bash
# Backend - Multiple specialized services
packages/backend/src/features/avatar/
  avatar.router.ts              # Single router
  avatar-db.service.ts          # Database operations
  avatar-storage.service.ts     # R2/storage operations
  avatar-transform.service.ts   # Image transformation
  avatar-validation.service.ts  # File validation

# Core - Configuration + schema + contract
packages/core/src/features/avatar/
  avatar.contract.ts
  avatar.schema.ts
  avatar.config.ts              # Shared configuration constants
```

**Note:** Generic image processing (Cloudflare Images binding) lives in `lib/images.ts`, not in the avatar feature, since it's reusable across features.

---

## Other Packages

### Email (`packages/email/`)

Email templates using react-email:

```
email/
  src/
    components/          # Reusable email components
      email-layout.tsx   # Base layout wrapper
      email-button.tsx   # Styled button
      email-text.tsx     # Typography component
    templates/           # Email templates
      verification.tsx   # Email verification
      password-reset.tsx # Password reset
```

Import via: `@cutsheet/email/templates/{name}`

### Testing (`packages/testing/`)

Shared test utilities with explicit exports:

```
testing/
  src/
    user.ts       # User factory (Fishery)
    seed.ts       # API-based test seeding
    fixtures.ts   # Playwright fixtures
```

Import via: `@cutsheet/testing/user`, `@cutsheet/testing/seed`, `@cutsheet/testing/fixtures`

### Infra (`packages/infra/`)

Infrastructure utilities:

```
infra/
  src/
    cloudflare-access.ts  # Cloudflare Access helpers
```

Import via: `@cutsheet/infra/cloudflare-access`

---

## Code Style

When uncertain about a convention, follow the pattern in the closest existing example file in the same directory.

Ultracite/Biome enforces these standards:

- **Formatting**: Run `bun run fix` before committing
- **Type safety**: Use `unknown` or proper generics (preserves type inference)
- **Async**: Await all promises, prefer async/await over .then() chains
- **React**: Function components, proper hook dependencies
- **Naming**: Self-documenting names (`getUserById` is clearer than `get`)

---

## Quick Reference

| Location | Pattern | Example |
|----------|---------|---------|
| `features/{f}/` | `{entity}.{type}.ts` | `chat.router.ts` |
| `features/{f}/` sub-entity | `{sub-entity}.{type}.ts` | `message-part.table.ts` |
| `features/{f}/` compound | `{compound-entity}.{type}.ts` | `message-stream.service.ts` |
| `features/{f}/` config | `{entity}.config.ts` | `avatar.config.ts` |
| `features/{f}/` workflow | `{entity}.workflow.ts` | `title-generation.workflow.ts` |
| `features/{f}/` agent | `{entity}.agent.ts` | `chat.agent.ts` |
| `lib/` | `{purpose}.ts` | `auth.ts`, `ai.ts` |
| `db/` | `{purpose}.ts` | `helpers.ts`, `columns.ts` |
| `shared/` | `{purpose}.schema.ts` | `pagination.schema.ts` |
| `routes/` | TanStack conventions | `chat.$id.tsx` |
| `routes/-{feature}/` | `{entity}.{type}.tsx` | `chat.view.tsx` |
| `components/` | kebab-case | `user-menu.tsx` |
| `hooks/` | `use-{name}.ts` | `use-keyboard-shortcuts.ts` |
| `types/` | `{name}.d.ts` | `better-auth.d.ts` |
| Unit tests | `{source}.test.ts` | `cursors.test.ts` |
| Integration tests | `{feature}.integration.test.ts` | `chat-crud.integration.test.ts` |
| E2E tests | `{name}.e2e.ts` | `sign-in.e2e.ts` |

---

## UX Conventions

These conventions ensure consistent, accessible, and responsive user experiences. See `apps/web/AGENTS.md` for implementation details.

### Form Submission

- **Always** use `LoadingButton` with `minDisplayMs={400}` to prevent flickering
- Disable inputs during submission to prevent duplicates
- Show success via `toast.success()`, errors via `FormError`

### Loading Placeholders

- Skeletons must match final layout structure (dimensions, spacing)
- Use `shimmer` for prominent areas, `pulse` (default) for secondary
- Define route-level `pendingComponent` for page transitions

### Optimistic Updates

**Use when:** success likely (>95%), rollback simple, immediate feedback valuable, server validation not critical.

**Avoid when:** server validation critical, significant side effects, failure would confuse users, action irreversible.

| Action | Optimistic? | Reason |
|--------|-------------|--------|
| Chat creation/rename/star | ✅ Yes | High success rate, simple rollback |
| Thumbs up/down | ✅ Yes | Non-critical, instant feedback |
| Profile/password change | ❌ No | Server validation required |
| Account deletion | ❌ No | Irreversible |

### Toast Messages

| Type | Format | Example |
|------|--------|---------|
| Success | `"[Entity] [past tense]"` | `"Profile updated"` |
| Error | `"Failed to [verb] [entity]"` | `"Failed to save feedback"` |
| With undo | `"[Action]..." + button` | `"Deleting chat..."` + Undo (5s) |

### Accessibility

| Requirement | Implementation |
|-------------|----------------|
| Dynamic content | `aria-live="polite"` regions |
| Significant actions | `useAnnounce()` hook |
| Form errors | `role="alert"` + `aria-live="polite"` |
| Animations | Respect `prefers-reduced-motion` |
| Focus | Visible focus rings on all interactive elements |

### Error Display

| Error Type | Component | Location |
|------------|-----------|----------|
| Form-level | `FormError` | Below title, above fields |
| Field-level | `FormField` built-in | Below input, animated |
| Route-level | `errorComponent` | Full page with retry |
| Mutation | `toast.error()` | Toast notification |

### Animation Tokens

| Token | Duration | Use Case |
|-------|----------|----------|
| `--duration-instant` | 100ms | Hover, focus |
| `--duration-fast` | 150ms | Toggles, tabs |
| `--duration-normal` | 200ms | Modals, dropdowns |
| `--duration-slow` | 300ms | Page transitions |
