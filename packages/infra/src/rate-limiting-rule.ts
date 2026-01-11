import type { Context } from "alchemy"
import { Resource } from "alchemy"
import {
  CloudflareApiError,
  type CloudflareApiOptions,
  createCloudflareApi,
} from "alchemy/cloudflare"

interface CloudflareApiResponse<T> {
  result: T
  success: boolean
  errors: Array<{ code: number; message: string }>
  messages: string[]
}

async function extractResult<T>(
  label: string,
  promise: Promise<Response>
): Promise<T> {
  const response = await promise.catch((cause) => {
    throw new Error(`Failed to ${label}: Failed to fetch`, { cause })
  })
  const json = (await response.json().catch(() => {
    throw new Error(
      `Failed to ${label} (${response.status}): Invalid API response`
    )
  })) as CloudflareApiResponse<T>

  if (json.success) {
    return json.result
  }

  throw new CloudflareApiError(
    `Failed to ${label} (${response.status} ${response.statusText}):\n${json.errors.map((e) => `- [${e.code}] ${e.message}`).join("\n")}`,
    response,
    json.errors
  )
}

export interface RateLimitingRuleProps extends CloudflareApiOptions {
  zoneId: string
  description: string
  expression: string
  action: "block" | "challenge" | "managed_challenge"
  requestsPerPeriod: number
  period: 10 | 60 | 120 | 300 | 600
  mitigationTimeout: number
  countByIp?: boolean
}

export interface RateLimitingRule {
  resourceType: "rate_limiting_rule"
  zoneId: string
  rulesetId: string
  ruleId: string
  description: string
}

interface Ruleset {
  id: string
  rules?: Array<{ id: string; description?: string }>
}

interface Rule {
  id: string
  description?: string
}

const HTTP_RATELIMIT_PHASE = "http_ratelimit"

export function RateLimitingRule(
  id: string,
  props: RateLimitingRuleProps
): Promise<RateLimitingRule> {
  return _RateLimitingRule(id, props)
}

const _RateLimitingRule = Resource(
  "cloudflare::RateLimitingRule",
  async function (
    this: Context<RateLimitingRule>,
    _id: string,
    props: RateLimitingRuleProps
  ): Promise<RateLimitingRule> {
    const api = await createCloudflareApi(props)

    const characteristics = ["cf.colo.id"]
    if (props.countByIp !== false) {
      characteristics.push("ip.src")
    }

    const ruleBody = {
      description: props.description,
      expression: props.expression,
      action: props.action,
      ratelimit: {
        characteristics,
        period: props.period,
        requests_per_period: props.requestsPerPeriod,
        mitigation_timeout: props.mitigationTimeout,
      },
    }

    if (this.phase === "delete") {
      if (this.output?.rulesetId && this.output?.ruleId) {
        await api
          .delete(
            `/zones/${props.zoneId}/rulesets/${this.output.rulesetId}/rules/${this.output.ruleId}`
          )
          .catch(() => null)
      }
      return this.destroy()
    }

    const ruleset = await extractResult<Ruleset>(
      "get rate limit ruleset",
      api.get(
        `/zones/${props.zoneId}/rulesets/phases/${HTTP_RATELIMIT_PHASE}/entrypoint`
      )
    ).catch(() => null)

    let rulesetId: string
    let ruleId: string

    if (ruleset) {
      rulesetId = ruleset.id
      const existingRule = ruleset.rules?.find(
        (r) => r.description === props.description
      )

      if (existingRule) {
        const updated = await extractResult<Rule>(
          "update rate limit rule",
          api.patch(
            `/zones/${props.zoneId}/rulesets/${rulesetId}/rules/${existingRule.id}`,
            ruleBody
          )
        )
        ruleId = updated.id
      } else {
        const created = await extractResult<Rule>(
          "create rate limit rule",
          api.post(
            `/zones/${props.zoneId}/rulesets/${rulesetId}/rules`,
            ruleBody
          )
        )
        ruleId = created.id
      }
    } else {
      const created = await extractResult<Ruleset>(
        "create rate limit ruleset",
        api.post(`/zones/${props.zoneId}/rulesets`, {
          name: "Rate limiting rules",
          kind: "zone",
          phase: HTTP_RATELIMIT_PHASE,
          rules: [ruleBody],
        })
      )
      rulesetId = created.id
      ruleId = created.rules?.[0]?.id ?? ""
    }

    return {
      resourceType: "rate_limiting_rule",
      zoneId: props.zoneId,
      rulesetId,
      ruleId,
      description: props.description,
    }
  }
)
