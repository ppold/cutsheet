# Core Package

Shared Zod schemas and oRPC contracts. Pure types—zero runtime code.

## Structure

```
src/features/{name}/
  {name}.schema.ts     # Zod schemas + types
  {name}.contract.ts   # oRPC API contract
  {name}.config.ts     # Feature configuration constants (optional)
src/shared/
  api.schema.ts        # Error schemas (NOT_FOUND, etc.)
  pagination.schema.ts # Cursor pagination types
src/
  contract.ts          # Root contract (combines all feature contracts)
  typeid.ts            # TypeID utilities (branded IDs)
```

## Patterns

| Pattern | Example |
|---------|---------|
| Schema | `features/chat/chat.schema.ts` |
| Contract | `features/chat/chat.contract.ts` |
| Config | `features/avatar/avatar.config.ts` |
| Pagination | `shared/pagination.schema.ts` |
| Sub-entity | `features/message/message-feedback.schema.ts` |
| PubSub | `features/pubsub/pubsub.schema.ts` |
| Health | `features/health/health.contract.ts` |
| Auth | `features/auth/auth.schema.ts` |
| User | `features/user/user.schema.ts` |

## Importing

```typescript
import { ChatSchema } from "@cutsheet/core/features/chat/chat.schema"
import { chatContract } from "@cutsheet/core/features/chat/chat.contract"
import { AVATAR_CONFIG } from "@cutsheet/core/features/avatar/avatar.config"
```

## Conventions

- Export Zod schema AND inferred type: `ChatSchema` + `type Chat`
- Use branded types for IDs: `z.string().brand<"ChatId">()`
- Contracts define routes, inputs, outputs, and error types
- Config files export constants shared between frontend and backend
