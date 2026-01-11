# Future Auth Security Roadmap

Advanced security features to consider when the product matures.

## Current State

- Argon2id password hashing (Rust worker, unique salts)
- Cloudflare WAF leaked credential detection (15B+ passwords)
- WAF rate limiting (10 req/10s on `/api/auth/*`)
- App-level rate limiting backup
- zxcvbn client-side strength meter
- NIST/OWASP compliant (8-128 chars, no composition rules)

## Future Features

### Account Lockout (Per-Email)

**Why:** Better Auth's rate limiting is IP-based. Distributed attacks rotating IPs bypass it.

**Implementation:**
- Durable Object to track failed attempts per email (strong consistency required)
- Hook into Better Auth's `before`/`after` middleware
- OWASP recommends: 3-5 failures → 5-30 min lockout
- Consider exponential backoff: 1min → 2min → 5min → 15min

**Storage:** Durable Objects (not KV - eventual consistency creates exploitable window)

### Login Anomaly Detection

**Why:** Detect compromised credentials being used from unusual locations.

**Signals available from `request.cf`:**
- `country`, `region`, `city`
- `asn`, `asOrganization`
- `timezone`

**Implementation:**
- D1 table for login history
- Compare against user's baseline (last 30 days)
- Risk scoring: new country (+30), new ASN (+20), impossible travel (+40)

**Response tiers:**
| Risk Score | Action |
|------------|--------|
| 0-20 | Allow silently |
| 21-40 | Allow, log for review |
| 41-60 | Require email verification |
| 61-80 | Require MFA step-up |
| 81-100 | Block, notify user |

### Session Fingerprinting

**Why:** Detect session token theft/hijacking.

**Stable signals (use these):**
- User-Agent
- Accept-Language
- ASN

**Volatile signals (avoid for binding):**
- Exact IP (mobile users change constantly)

**Implementation:**
- Hash stable signals, store with session
- Validate on each authenticated request
- Mismatch → force re-auth or terminate session

## When to Implement

These features matter when you have:
- High-value accounts worth targeting individually
- Compliance requirements (SOC2, HIPAA, etc.)
- Evidence of sophisticated attacks in logs
- Significant user base worth protecting

## References

- [Better Auth Hooks](https://www.better-auth.com/docs/concepts/hooks)
- [Cloudflare request.cf object](https://developers.cloudflare.com/workers/runtime-apis/request/#the-cf-property-requestinitcfproperties)
- [OWASP Authentication Cheatsheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
