# Cutsheet

AI chat application: TanStack Start frontend + oRPC on Cloudflare Workers.

## Commands

```bash
bun run dev              # Start all packages
bun run typecheck        # TypeScript type checking
bun run fix              # Format + lint
bun run test             # Unit tests
bun run test:e2e         # Playwright E2E
bun run db:generate      # Generate migration
```

## Action Defaults

Implement changes directly without asking, except:

**Confirm First:**
- Database schema changes (tables, columns)
- Installing new dependencies
- Modifying CI/CD workflows (.github/)
- Infrastructure changes (alchemy.run.ts)

**Required Practices:**
- Use `unknown` or proper generics for untyped values (preserves type safety)
- Import directly from source files (avoids circular dependencies, enables tree-shaking)
- Create feature branches for all changes (protects main branch stability)
- Confirm before deleting files (prevents accidental data loss)
- Keep secrets in .env files untouched (security boundary)
- NEVER propose changes to code you haven't read. If a user asks about or wants you to modify a file, read it first. Understand existing code before suggesting modifications.
- Avoid over-engineering. Only make changes that are directly requested or clearly necessary. Keep solutions simple and focused.
  - Don't add features, refactor code, or make "improvements" beyond what was asked. A bug fix doesn't need surrounding code cleaned up. A simple feature doesn't need extra configurability. Don't add docstrings, comments, or type annotations to code you didn't change. Only add comments where the logic isn't self-evident.
  - Don't add error handling, fallbacks, or validation for scenarios that can't happen. Trust internal code and framework guarantees. Only validate at system boundaries (user input, external APIs). Don't use feature flags or backwards-compatibility shims when you can just change the code.
  - Don't create helpers, utilities, or abstractions for one-time operations. Don't design for hypothetical future requirements. The right amount of complexity is the minimum needed for the current task—three similar lines of code is better than a premature abstraction.
  - Avoid backwards-compatibility hacks like renaming unused `_vars`, re-exporting types, adding `// removed` comments for removed code, etc. If something is unused, delete it completely.

## Reference Docs

For coding patterns and file naming: @CONVENTIONS.md
For Alchemy/Cloudflare infrastructure: @.cursor/rules/alchemy_cloudflare.mdc
For production deployment: @docs/production-setup.md

## Package-Specific Context

When working in a specific area, read the local AGENTS.md:

- @apps/web/AGENTS.md — Frontend (routes, components, hooks)
- @packages/backend/AGENTS.md — Backend (oRPC, Drizzle, Workers)
- @packages/core/AGENTS.md — Core (contracts, schemas, TypeID)
- @packages/design-tokens/AGENTS.md — Design tokens (colors, typography, spacing)
- @packages/email/AGENTS.md — Email templates (react-email)
- @packages/infra/AGENTS.md — Infrastructure utilities
- @packages/testing/AGENTS.md — Test utilities (factories, fixtures)
- @apps/web/e2e/AGENTS.md — E2E tests (Playwright fixtures)

## Browser Testing (Chrome DevTools MCP)

When using Chrome DevTools MCP to test the application in a browser:

**Test Account Credentials:**
- Email: `test@example.com`
- Password: `examplepassword`

**Setup:**
1. Ensure dev server is running: `bun run dev` (automatically seeds the test user)
2. Navigate to `http://localhost:5173`

**Login Flow:**
1. Click "Sign in" or navigate to `/auth/sign-in`
2. Enter the test credentials above
3. Submit the form

The test account is created with email verification disabled in dev mode, so no email confirmation is needed.
