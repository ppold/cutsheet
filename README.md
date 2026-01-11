# Cutsheet

[![Deployed with Alchemy](https://alchemy.run/alchemy-badge.svg)](https://alchemy.run)

An AI chat application built with TanStack Start and Cloudflare Workers.

---

## Development

Development runs in an isolated container using [Dev Containers](https://containers.dev/). This provides a consistent environment with PostgreSQL, Bun, and OpenCode pre-installed.

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) installed and running
- [VS Code](https://code.visualstudio.com/) with [Dev Containers extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers)
- A [Cloudflare account](https://dash.cloudflare.com/sign-up) (free tier works)
- An [Anthropic API key](https://console.anthropic.com/)

### Setup

```bash
# Clone and enter the project
git clone <repo-url>
cd cutsheet

# Generate .env with secrets (ALCHEMY_PASSWORD, BETTER_AUTH_SECRET)
bun run env:init
```

Then add your `ANTHROPIC_API_KEY` to `.env` from [console.anthropic.com](https://console.anthropic.com/).

Everything else is optional for local development (Google OAuth, Resend email, etc.).

### Configure Cloudflare (On Host)

Before opening the Dev Container, configure Alchemy on your local machine:

```bash
bun alchemy configure --profile cutsheet  # Select: Cloudflare > OAuth
bun alchemy login --profile cutsheet      # Authorize in browser
```

The Dev Container will automatically copy these credentials from your host.

### Starting the Dev Container

1. Open the project in VS Code
2. Press `Cmd+Shift+P` (Mac) or `Ctrl+Shift+P` (Windows/Linux)
3. Select "Dev Containers: Reopen in Container"
4. Wait for the container to build (first run takes a few minutes)

### Running the App

Once inside the container, start the app using VS Code's debugger:

1. Press `F5` or go to **Run and Debug** panel
2. Select the launch configuration
3. The app will start with debugging enabled

### Reset Database

```bash
docker compose -f .devcontainer/docker-compose.yml --project-name cutsheet_devcontainer down -v
```

The container includes:
- PostgreSQL 17 (accessible at `postgres:5432`)
- Bun + Node.js runtimes
- OpenCode CLI + Alchemy credentials (from host)
- Dependencies auto-installed (including Playwright)
- VS Code extensions: Biome, OpenCode, TypeScript

---

## CI/CD Setup (Admins Only)

> **Stop here if you're just contributing.**

For setting up automated deployments, see **[docs/production-setup.md](docs/production-setup.md)**.

### How Deployments Work

| Trigger | Stage | What Happens |
|---------|-------|--------------|
| Push to `main` | `prod` | Deploys to production |
| Open PR | `pr-{number}` | Creates preview environment |
| Push to PR | `pr-{number}` | Updates preview environment |
| Close/Merge PR | `pr-{number}` | Destroys preview environment |

Preview URLs are automatically posted as PR comments.

---

## Tech Stack

- **Frontend**: TanStack Start, React 19, Tailwind CSS 4, shadcn/ui
- **Backend**: oRPC on Cloudflare Workers, Neon PostgreSQL (via Hyperdrive), Drizzle ORM
- **Real-time**: PartyKit for WebSocket channels
- **AI**: Anthropic Claude Sonnet 4 via AI SDK
- **Infrastructure**: Alchemy for Cloudflare deployment, Cloudflare Workflows

## Project Structure

```
.
├── apps/
│   └── web/               # TanStack Start frontend
│       └── e2e/           # Playwright E2E tests
├── packages/
│   ├── backend/           # oRPC API on Cloudflare Workers
│   ├── core/              # Shared contracts, schemas, TypeID
│   ├── email/             # Email templates (react-email)
│   ├── infra/             # Cloudflare Access utilities
│   └── testing/           # Test utilities (factories, fixtures)
├── docs/                  # Documentation (production setup, etc.)
├── alchemy.run.ts         # Infrastructure definition
├── .github/
│   └── workflows/
│       ├── ci.yml         # Lint, typecheck, unit tests
│       ├── deploy.yml     # Deploy + cleanup
│       └── e2e.yml        # E2E tests
```

## Scripts

```bash
# Development
bun run dev              # Start local development
bun run build            # Build all packages

# Code Quality
bun run typecheck        # Run TypeScript checks
bun run check            # Run linter (ultracite)
bun run fix              # Auto-fix lint issues

# Testing
bun run test             # Run unit tests
bun run test:backend     # Run backend tests only
bun run test:e2e         # Run E2E tests
bun run test:e2e:ui      # Run E2E tests (interactive UI)
bun run test:e2e:debug   # Run E2E tests (debug mode)

# Database
bun run db:generate      # Generate database migration

# Email
bun run email:preview    # Preview email templates

# Infrastructure
bun run deploy           # Deploy to Cloudflare
bun run destroy          # Destroy infrastructure
```

## Database Migrations

Table schemas live in `packages/backend/src/features/**/*.table.ts`. After editing, run `bun run db:generate` to create a migration. Migrations run automatically on deploy.

## Contributing

See **[CONVENTIONS.md](CONVENTIONS.md)** for coding patterns and file naming conventions.

## Troubleshooting

### "No credentials found" error

On your host machine (not inside the container), run:
```bash
bun alchemy login --profile cutsheet
```
Then rebuild the Dev Container to copy the fresh credentials.

### "Provider not found" error

On your host machine (not inside the container), run:
```bash
bun alchemy configure --profile cutsheet
```
Then rebuild the Dev Container to copy the configuration.
