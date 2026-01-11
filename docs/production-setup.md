# Production Setup

Complete guide for deploying Cutsheet to your own infrastructure.

## Quick Start Paths

Choose your deployment approach:

| Path | Setup Time | Features | Best For |
|------|------------|----------|----------|
| **Minimal** | 15 min | Full app on `.workers.dev` URL, manual email verification | Testing, demos, personal use |
| **+ Email** | +30 min | + Automatic email verification | Real users (requires domain) |
| **+ OAuth** | +15 min | + Google sign-in | Professional apps (requires domain for production) |
| **Full Production** | 60 min | Everything + custom domain | Production deployment |

All paths require: Cloudflare + Neon + Anthropic accounts

---

## 0. Clone the Repository

```bash
git clone <repo-url>
cd cutsheet
```

> **Note**: The deployment automatically configures authentication URLs based on your custom domain (if set) or your Cloudflare Workers subdomain. No manual configuration files needed!

---

## Required Accounts

Minimum accounts needed to deploy:

| Service | Purpose | Pricing |
|---------|---------|---------|
| [Cloudflare](https://dash.cloudflare.com/sign-up) | Hosting (Workers, R2, Hyperdrive) | Free tier works |
| [Neon](https://console.neon.tech/) | PostgreSQL database | Free tier: 0.5GB |
| [Anthropic](https://console.anthropic.com/) | Claude AI API | Pay-per-use |

> **Your app will deploy to a `.workers.dev` URL** (e.g., `cutsheet-website.your-account.workers.dev`)

## Optional Features

Add these to enable additional functionality:

| Service | Enables | Pricing | Requires Domain? |
|---------|---------|---------|------------------|
| [Resend](https://resend.com/) | Automatic email verification & password reset | Free tier: 3k/month | **Yes** |
| [Google Cloud](https://console.cloud.google.com/) | "Sign in with Google" | Free | Testing: No<br>Production: **Yes** |
| [Cloudflare Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) | Bot protection for auth forms | Free | No |
| [Tavily](https://tavily.com/) | Web search tool for AI chat | Free tier: 1k searches/month | No |
| [Jina AI](https://jina.ai/) | Enhanced web content fetching for AI | Free tier: 20 RPM (500 with key) | No |
| Custom Domain | Professional URL, required for email/OAuth | Varies (~$10/year) | N/A |

### Without Optional Features

- **No Resend**: Verification URLs logged to console. Use `bunx wrangler tail` to copy links and manually share with users. Fine for testing, not sustainable for real users.
- **No Google OAuth**: Users can still sign up/in with email/password.
- **No Turnstile**: Auth forms work without bot protection (consider enabling for production).
- **No Tavily**: AI chat works but can't search the web for current information.
- **No Jina AI**: AI chat can still fetch web content but with lower rate limits (20 RPM vs 500 RPM).
- **No Custom Domain**: App works on `.workers.dev` URL. Less professional, but fully functional.

> **Adding features later**: You can add any of these features anytime by updating GitHub secrets and pushing. No need to redeploy from scratch.

---

## 1. Cloudflare Setup

### Create Account

1. Sign up at [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up)
2. Verify your email

### Create API Token

The deployment needs a Cloudflare API token with specific permissions.

**Option A: Using Alchemy CLI + Manual Step**

```bash
bun alchemy util create-cloudflare-token --profile cutsheet
```

> ⚠️ **IMPORTANT**: The Alchemy CLI does NOT add `Zone > Zone WAF > Edit` permission (required for rate limiting with custom domains). After creating the token, you must **manually edit it** to add this permission:
>
> 1. Go to [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens)
> 2. Find the token you just created and click **Edit**
> 3. Add permission: `Zone > Zone WAF > Edit`
> 4. Save the token

**Option B: Manual Creation**

1. Go to [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens)
2. Click **Create Token**
3. Use **Custom Token** with these permissions:
   - `Account > Workers Scripts > Edit`
   - `Account > Workers KV Storage > Edit`
   - `Account > Workers R2 Storage > Edit` (for avatar storage)
   - `Account > Cloudflare Images > Edit` (for image transforms)
   - `Zone > Workers Routes > Edit`
   - `Zone > Zone WAF > Edit` (for rate limiting rules) ← **Required for custom domains!**
   - `Zone > DNS > Edit`


---

## 2. Neon Database Setup

### Create Account & Project

1. Sign up at [console.neon.tech](https://console.neon.tech/)
2. Create a new project:
   - **Name**: `cutsheet` (or your preferred name)
   - **Region**: Choose closest to your users (e.g., `aws-us-east-1`)
   - **Postgres Version**: 17

### Get API Key

1. Go to [console.neon.tech/app/settings/api-keys](https://console.neon.tech/app/settings/api-keys)
2. Click **Generate new API key**
3. Name it (e.g., "Cutsheet Production")
4. Copy the key immediately — it's only shown once!

The deployment will automatically:
- Create the production database
- Create isolated branches for PR previews
- Run migrations on deploy

### Free Tier Limits

| Limit | Value |
|-------|-------|
| Storage | 0.5 GB |
| Compute hours | 191.9 hours/month |
| Branches | 10 |

---

## 3. Anthropic API Key

### Get API Key

1. Sign up at [console.anthropic.com](https://console.anthropic.com/)
2. Go to [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys)
3. Click **Create Key**
4. Name it (e.g., "Cutsheet Production")
5. Copy the key

Claude API is pay-per-use. See [anthropic.com/pricing](https://www.anthropic.com/pricing) for current rates.

| Model | Input | Output |
|-------|-------|--------|
| Claude Sonnet 4 | $3/MTok | $15/MTok |

---

## 4. Resend Email Setup (Optional)

Enables automatic email verification and password reset emails. **Requires a custom domain.**

> **Note**: Email verification is always required in production to prevent spam/bot accounts. Without Resend, verification URLs are logged to server console - tail logs with `bunx wrangler tail` and manually share links with users. This works for initial testing but isn't sustainable for real users.

### Create Account

1. Sign up at [resend.com/signup](https://resend.com/signup)
2. Verify your email address

### Get API Key

1. Go to [resend.com/api-keys](https://resend.com/api-keys)
2. Click **Create API Key**
3. Name it (e.g., "Cutsheet Production")
4. Select **Sending access**
5. Copy the key immediately — it's only shown once!

### Verify Your Domain

1. Go to [resend.com/domains](https://resend.com/domains)
2. Click **Add Domain**
3. Enter a subdomain: `mail.yourdomain.com`
4. Add the DNS records provided by Resend:
   - **SPF Record** (TXT)
   - **DKIM Record** (TXT)
5. Click **Verify** (takes 15 min to 72 hours)

### Free Tier Limits

| Limit | Value |
|-------|-------|
| Emails/month | 3,000 |
| Emails/day | 100 |
| Domains | 1 |

---

## 5. Google OAuth (Optional)

Enable "Sign in with Google" functionality.

> **Domain Requirement**: Works with `.workers.dev` for testing. For production apps requiring Google verification, you'll need a custom domain you can verify in Google Search Console.

### Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click the project dropdown → **New Project**
3. Name it (e.g., "Cutsheet") and click **Create**

### Configure OAuth Consent Screen

1. Navigate to **APIs & Services** → **OAuth consent screen**
2. Select **External** (allows any Google user) → **Create**
3. Fill in required fields:
   - **App name**: Cutsheet
   - **User support email**: Your email
   - **Developer contact**: Your email
4. Click **Save and Continue** through Scopes and Test Users
5. Add your email as a test user (required while app is in "Testing" mode)

### Create OAuth Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Select **Web application**
4. Add **Authorized JavaScript Origins**:
   - With custom domain: `https://your-domain.com`
   - With workers.dev: `https://cutsheet-website.your-account.workers.dev`
5. Add **Authorized Redirect URIs**:
   - With custom domain: `https://your-domain.com/api/auth/callback/google`
   - With workers.dev: `https://cutsheet-website.your-account.workers.dev/api/auth/callback/google`
6. Click **Create**
7. Copy **Client ID** and **Client Secret**

> **Tip**: You can add both URLs during development, then remove the workers.dev URL once you have a custom domain.

> **Note**: Apps in "Testing" mode only allow whitelisted test users. To allow any Google user, publish your app in the OAuth consent screen (may require verification).

---

## 6. Custom Domain Setup (Optional)

Use your own domain instead of `.workers.dev`. **Required for Resend and recommended for production Google OAuth.**

### Add Domain to Cloudflare

1. Go to Cloudflare dashboard → **Add a Site**
2. Enter your domain (e.g., `myapp.com`)
3. Choose the Free plan
4. Cloudflare will scan your DNS records
5. Update your domain's nameservers to Cloudflare's (at your domain registrar)
6. Wait for DNS propagation (usually < 1 hour)

### Get Zone ID

1. Go to your domain's overview page in Cloudflare
2. Scroll down to **API** section on the right
3. Copy the **Zone ID**

### Configure GitHub Secrets

Add these two secrets to your repository:

| Secret | Value |
|--------|-------|
| `CLOUDFLARE_ZONE_ID` | Zone ID from Cloudflare dashboard |
| `CUSTOM_DOMAIN` | Your domain (e.g., `myapp.com`) |

### Enable Leaked Credential Detection (Optional)

Blocks sign-ups using passwords found in data breaches:

1. Go to your domain → **Security** → **Settings**
2. Under **Incoming traffic detections**, enable **Leaked credentials**
3. Go to your domain → **Rules** → **Settings** → **Managed Transforms**
4. Under **HTTP request headers**, enable **Add leaked credentials checks header**
5. Test with email `CF_EXPOSED_USERNAME@example.com` and password `CF_EXPOSED_PASSWORD`

---

## 7. Cloudflare Turnstile (Optional)

Bot protection for authentication forms (sign-up, sign-in, password reset).

> **Note**: Turnstile is Cloudflare's CAPTCHA alternative. It's free and provides invisible bot detection for most users.

### Get Site Key and Secret Key

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/) → Select your account
2. Navigate to **Turnstile** in the left sidebar
3. Click **Add Site**
4. Configure:
   - **Site name**: Cutsheet Production
   - **Domain**: Your production domain (or `*.workers.dev` for workers.dev deployment)
   - **Widget Mode**: Managed (Recommended)
5. Click **Create**
6. Copy **Site Key** and **Secret Key**

> **Important**: Add **Site Key** as `TURNSTILE_SITE_KEY` and **Secret Key** as `TURNSTILE_SECRET_KEY` to your GitHub secrets. The deployment automatically configures both frontend and backend with these values.

### Test Keys

For local development, use Cloudflare's test keys (always pass):
- **Site Key**: `1x00000000000000000000AA`
- **Secret Key**: `1x0000000000000000000000000000000AA`

---

## 8. Tavily Web Search (Optional)

Enable AI chat to search the web for current information and recent events.

### Get API Key

1. Sign up at [tavily.com](https://tavily.com/)
2. Go to [app.tavily.com/home](https://app.tavily.com/home)
3. Copy your API key from the dashboard

### Free Tier Limits

| Limit | Value |
|-------|-------|
| Searches/month | 1,000 |

---

## 9. Jina AI Reader (Optional)

Enhanced web content fetching for AI chat. Jina AI works without an API key (20 RPM), but adding a key increases rate limits to 500 RPM.

### Get API Key

1. Sign up at [jina.ai](https://jina.ai/)
2. Go to [jina.ai/reader](https://jina.ai/reader)
3. Get your API key from the dashboard

### Free Tier Limits

| Configuration | Rate Limit |
|---------------|------------|
| Without API key | 20 requests/minute |
| With API key | 500 requests/minute |

---

## 10. GitHub Secrets

Add all secrets to your repository: **Settings** → **Secrets and variables** → **Actions**

---

> ## ⚠️ CRITICAL: Alchemy Secrets Must Be Shared Across Apps
>
> **If you have multiple Alchemy apps in the same Cloudflare account**, these two secrets **MUST BE IDENTICAL** across all apps:
>
> - `ALCHEMY_PASSWORD`
> - `ALCHEMY_STATE_TOKEN`
>
> **Why?** Alchemy stores deployment state in a shared Cloudflare KV namespace. All apps in the same account must use the same state token (to identify the KV namespace) and password (to encrypt/decrypt the data). Using different values will cause resource conflicts and deployment failures.
>
> **Action:**
> - **First Alchemy app in this account?** Generate new values (see below)
> - **Already have other Alchemy apps?** Copy the existing `ALCHEMY_PASSWORD` and `ALCHEMY_STATE_TOKEN` from your other repository's secrets
>
> **Only `BETTER_AUTH_SECRET` should be unique per app** (it encrypts auth sessions for this specific app)

---

### Required Secrets

| Secret | How to Get It |
|--------|---------------|
| `ALCHEMY_PASSWORD` | `openssl rand -base64 32` — **⚠️ Must match other Alchemy apps (see warning above)** |
| `ALCHEMY_STATE_TOKEN` | `openssl rand -base64 32` — **⚠️ Must match other Alchemy apps (see warning above)** |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32` — **⚠️ Must be unique per app** |
| `CLOUDFLARE_API_TOKEN` | [Cloudflare Setup](#1-cloudflare-setup) |
| `ANTHROPIC_API_KEY` | [Anthropic Setup](#3-anthropic-api-key) |
| `NEON_API_KEY` | [Neon Setup](#2-neon-database-setup) |
| `ACCESS_ALLOWED_EMAILS` | Comma-separated emails (e.g., `you@example.com,team@example.com`) |

> **Note**: `ACCESS_ALLOWED_EMAILS` is required for PR previews. Without it, PR deployments fail. This ensures preview environments are always protected.

### Optional Secrets

Enable features by adding these:

| Secret | Enables | How to Get It |
|--------|---------|---------------|
| `RESEND_API_KEY` | Automatic email verification | [Resend Setup](#4-resend-email-setup-optional) |
| `RESEND_FROM_EMAIL` | Email sender address | Your verified domain (e.g., `noreply@mail.yourdomain.com`) |
| `GOOGLE_CLIENT_ID` | Google sign-in | [Google OAuth Setup](#5-google-oauth-optional) |
| `GOOGLE_CLIENT_SECRET` | Google sign-in | [Google OAuth Setup](#5-google-oauth-optional) |
| `TURNSTILE_SITE_KEY` | Bot protection for auth forms | [Turnstile Setup](#7-cloudflare-turnstile-optional) |
| `TURNSTILE_SECRET_KEY` | Bot protection for auth forms | [Turnstile Setup](#7-cloudflare-turnstile-optional) |
| `TAVILY_API_KEY` | Web search for AI chat | [Tavily Setup](#8-tavily-web-search-optional) |
| `JINA_API_KEY` | Enhanced web content fetching | [Jina AI Setup](#9-jina-ai-reader-optional) |
| `CLOUDFLARE_ZONE_ID` | Custom domain (required if `CUSTOM_DOMAIN` is set) | [Custom Domain Setup](#6-custom-domain-setup-optional) |
| `CUSTOM_DOMAIN` | Custom domain (enables WAF rate limiting) | Your domain (e.g., `myapp.com`) |

> **Note about rate limiting**: Custom domain enables edge/WAF rate limiting rules for enhanced protection. Without it, worker-level rate limiting is still active but less robust against distributed attacks.

### Advanced/Operational Secrets (Optional)

These are optional environment variables for customization and debugging:

| Secret | Purpose | Default | How to Get It |
|--------|---------|---------|---------------|
| `LOG_LEVEL` | Backend logging verbosity | `warning` (prod), `debug` (dev) | One of: `trace`, `debug`, `info`, `warn`, `error`, `fatal` |

---

## 11. Deploy

Once all secrets are configured:

1. Push to `main` branch
2. GitHub Actions will automatically deploy to production
3. Check the Actions tab for deployment status
4. Find your URL in the deployment logs:
   - **Without custom domain**: `https://cutsheet-website.your-account.workers.dev`
   - **With custom domain**: `https://your-domain.com`

### Verify Deployment

After deployment succeeds:

1. Visit your production URL
2. Create a test account:
   - Sign up with an email
   - **Without Resend**: Run `bunx wrangler tail` to get verification URL from logs
   - **With Resend**: Check your email for verification link
3. Test AI chat functionality
4. **(Optional)** Test Google sign-in if configured

---

## 12. Troubleshooting

### Deployment fails with "missing secret"

Ensure all required secrets are set in GitHub repository settings.

### Database connection errors

1. Verify `NEON_API_KEY` is correct
2. Check Neon dashboard for project status
3. Ensure the project region matches your Cloudflare Workers region

### Email not sending (Resend configured)

1. Verify domain is verified in Resend dashboard
2. Check `RESEND_FROM_EMAIL` matches a verified domain
3. Check Resend dashboard for delivery logs

### Can't find verification URL (No Resend)

Run `bunx wrangler tail` in your terminal to see real-time logs, then sign up. The verification URL will appear in the output.

### Google sign-in not working

1. Verify redirect URIs match your production URL exactly (including `.workers.dev` or custom domain)
2. Check if app is still in "Testing" mode (only allows whitelisted test users)
3. Verify both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set
4. For `.workers.dev`: OAuth works for testing, but may need custom domain for production verification

### Custom domain not working

1. Ensure domain is added to Cloudflare
2. Verify `CLOUDFLARE_ZONE_ID` and `CUSTOM_DOMAIN` secrets are both set
3. Check DNS is proxied through Cloudflare (orange cloud icon)

### Authentication fails after deployment (sign-in/sign-up errors)

If authentication is failing:

1. **Check deployment logs**: Look for "Deployed: https://..." to confirm your URL
2. **Verify custom domain**: If using `CUSTOM_DOMAIN` secret, ensure it matches your actual domain and DNS is configured
3. **Check GitHub secrets**: Ensure all required secrets are set (especially `BETTER_AUTH_SECRET`)
4. **Test from correct URL**: Make sure you're accessing the correct deployment URL (custom domain or workers.dev as shown in logs)
