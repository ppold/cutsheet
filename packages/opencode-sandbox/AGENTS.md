# OpenCode Sandbox

Cloudflare Sandbox SDK POC that runs OpenCode in isolated containers with optional R2 storage.

## Sync Points

| This Package | Keep In Sync With |
|--------------|-------------------|
| `Dockerfile` (OpenCode install) | `.devcontainer/Dockerfile` |

## Structure

| File | Purpose |
|------|---------|
| `src/worker.ts` | Worker that manages sandbox instances |
| `Dockerfile` | Container image with OpenCode + tigrisfs |
| `entrypoint.sh` | Container startup script |
| `wrangler.jsonc` | Cloudflare Workers configuration |

## Development

```bash
cd packages/opencode-sandbox
bun run dev
```

## Deployment

```bash
cd packages/opencode-sandbox
bun run deploy
```

Requires Docker running locally for container image build.

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/exec` | POST | Execute command `{ command: string }` |
| `/opencode` | POST | Run OpenCode `{ prompt: string, workdir?: string }` |
| `/files/read?path=` | GET | Read file |
| `/files/write` | POST | Write file `{ path: string, content: string }` |
| `/files/list?path=` | GET | List directory |
| `/proxy/*` | ANY | Proxy to sandbox services |

## Sandbox ID

Pass `?id=<sandbox-id>` to any endpoint to use a specific sandbox instance. Same ID = same sandbox (persistent state).

## R2 Mount (Optional)

Set these secrets to enable R2 mount at `/mnt/r2`:

```bash
wrangler secret put R2_ACCOUNT_ID
wrangler secret put AWS_ACCESS_KEY_ID
wrangler secret put AWS_SECRET_ACCESS_KEY
wrangler secret put R2_BUCKET_NAME
wrangler secret put ANTHROPIC_API_KEY
```

## Example Usage

```bash
# Execute a command
curl -X POST https://opencode-sandbox.YOUR.workers.dev/exec \
  -H "Content-Type: application/json" \
  -d '{"command": "python3 --version"}'

# Run OpenCode
curl -X POST https://opencode-sandbox.YOUR.workers.dev/opencode \
  -H "Content-Type: application/json" \
  -d '{"prompt": "create a hello world python script"}'

# Read a file
curl "https://opencode-sandbox.YOUR.workers.dev/files/read?path=/workspace/hello.py"
```
