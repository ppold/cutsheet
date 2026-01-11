# Infrastructure Package

Alchemy resources for Cloudflare security features.

## Structure

| File | Purpose |
|------|---------|
| `src/cloudflare-access.ts` | AccessApplication + AccessPolicy Alchemy resources |
| `src/rate-limiting-rule.ts` | RateLimitingRule Alchemy resource for WAF rate limiting |

## Importing

```typescript
import { AccessApplication, AccessPolicy } from "@cutsheet/infra/cloudflare-access"
import { getAccessOrganization, getWorkersSubdomain } from "@cutsheet/infra/cloudflare-access"
import { RateLimitingRule } from "@cutsheet/infra/rate-limiting-rule"
```

## Resources

### AccessApplication

Creates a Cloudflare Access application to protect a domain:

```typescript
const app = await AccessApplication("preview-app", {
  domain: "preview.example.com",
  sessionDuration: "24h",
  appLauncherVisible: true,
})
```

### AccessPolicy

Defines who can access the application:

```typescript
await AccessPolicy("allow-team", {
  applicationId: app.id,
  decision: "allow",
  include: [
    { email: { email: "dev@example.com" } },
    { email_domain: { domain: "company.com" } },
  ],
})
```

## Helpers

| Function | Purpose |
|----------|---------|
| `getAccessOrganization()` | Get auth domain and org name |
| `getWorkersSubdomain()` | Get account's workers.dev subdomain |

## Selector Types

Policies support these selector types:

| Selector | Example |
|----------|---------|
| `email` | `{ email: { email: "user@example.com" } }` |
| `email_domain` | `{ email_domain: { domain: "company.com" } }` |
| `everyone` | `{ everyone: {} }` |
| `ip` | `{ ip: { ip: "192.168.1.0/24" } }` |
| `country` | `{ country: { country_code: "US" } }` |
| `github_organization` | `{ github_organization: { name: "org", teams: ["team"] } }` |

## RateLimitingRule

Creates a Cloudflare WAF rate limiting rule at the edge (before requests hit your Worker):

```typescript
await RateLimitingRule("auth-rate-limit", {
  zoneId: process.env.CLOUDFLARE_ZONE_ID,
  description: "Auth endpoint rate limiting",
  expression: '(http.request.uri.path contains "/api/auth/")',
  action: "block",
  requestsPerPeriod: 10,
  period: 10,
  mitigationTimeout: 60,
})
```

| Property | Type | Description |
|----------|------|-------------|
| `zoneId` | string | Cloudflare zone ID |
| `description` | string | Rule description (used to identify existing rules) |
| `expression` | string | Cloudflare expression for matching requests |
| `action` | `"block"` \| `"challenge"` \| `"managed_challenge"` | Action when rate exceeded |
| `requestsPerPeriod` | number | Max requests before triggering |
| `period` | `10` \| `60` \| `120` \| `300` \| `600` | Period in seconds |
| `mitigationTimeout` | number | Block duration in seconds after triggering |
| `countByIp` | boolean | Count per IP (default: true) |

Free tier allows 1 rate limiting rule. This protects auth endpoints at the edge before requests reach the Worker.
