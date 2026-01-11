import type { Context } from "alchemy"
import { Resource } from "alchemy"
import {
  type CloudflareApi,
  CloudflareApiError,
  type CloudflareApiOptions,
  createCloudflareApi,
} from "alchemy/cloudflare"

interface CloudflareApiResponse<T> {
  result: T
  success: boolean
  errors: Array<{ code: number; message: string; documentation_url?: string }>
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

interface AccessOrganizationResponse {
  auth_domain: string
  name: string
  is_ui_read_only: boolean
  created_at: string
  updated_at: string
}

export async function getAccessOrganization(
  options?: CloudflareApiOptions
): Promise<{ authDomain: string; name: string }> {
  const api = await createCloudflareApi(options)
  const result = await extractResult<AccessOrganizationResponse>(
    "get Access organization",
    api.get(`/accounts/${api.accountId}/access/organizations`)
  )
  return {
    authDomain: `https://${result.auth_domain}`,
    name: result.name,
  }
}

interface WorkersSubdomainResponse {
  subdomain: string
}

export async function getWorkersSubdomain(
  options?: CloudflareApiOptions
): Promise<string> {
  const api = await createCloudflareApi(options)
  const result = await extractResult<WorkersSubdomainResponse>(
    "get Workers subdomain",
    api.get(`/accounts/${api.accountId}/workers/subdomain`)
  )
  return result.subdomain
}

export interface AccessApplicationProps extends CloudflareApiOptions {
  name?: string
  domain: string
  applicationType?:
    | "self_hosted"
    | "saas"
    | "ssh"
    | "vnc"
    | "app_launcher"
    | "warp"
    | "biso"
    | "bookmark"
    | "dash_sso"
  sessionDuration?: string
  appLauncherVisible?: boolean
  logoUrl?: string
  adopt?: boolean
  delete?: boolean
}

export interface AccessApplication
  extends Omit<AccessApplicationProps, "delete" | "adopt"> {
  resourceType: "access_application"
  id: string
  aud: string
  name: string
  createdAt: string
  updatedAt: string
}

interface AccessApplicationApiResponse {
  id: string
  aud: string
  name: string
  domain: string
  type: string
  session_duration: string
  app_launcher_visible: boolean
  logo_url?: string
  created_at: string
  updated_at: string
}

export function AccessApplication(
  id: string,
  props: AccessApplicationProps
): Promise<AccessApplication> {
  return _AccessApplication(id, props)
}

const _AccessApplication = Resource(
  "cloudflare::AccessApplication",
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Alchemy Resource pattern with create/update/delete lifecycle
  async function (
    this: Context<AccessApplication>,
    id: string,
    props: AccessApplicationProps
  ): Promise<AccessApplication> {
    const applicationName =
      props.name ?? this.output?.name ?? this.scope.createPhysicalName(id)

    const api = await createCloudflareApi(props)
    const adopt = props.adopt ?? this.scope.adopt

    if (this.phase === "delete") {
      if (props.delete !== false && this.output?.id) {
        await deleteAccessApplication(api, this.output.id)
      }
      return this.destroy()
    }

    let appData: AccessApplicationApiResponse

    if (this.phase === "create" || !this.output?.id) {
      try {
        appData = await createAccessApplication(api, applicationName, props)
      } catch (err) {
        if (
          adopt &&
          err instanceof CloudflareApiError &&
          (err.message.includes("already exists") ||
            err.message.includes("duplicate"))
        ) {
          const existing = await findAccessApplicationByDomain(
            api,
            props.domain
          )
          if (!existing) {
            throw new Error(
              `Failed to find existing application for domain '${props.domain}' for adoption`
            )
          }
          appData = await getAccessApplication(api, existing.id)
        } else {
          throw err
        }
      }
    } else {
      appData = await updateAccessApplication(
        api,
        this.output.id,
        applicationName,
        props
      )
    }

    return {
      resourceType: "access_application",
      id: appData.id,
      aud: appData.aud,
      name: applicationName,
      domain: props.domain,
      applicationType: props.applicationType ?? "self_hosted",
      sessionDuration: props.sessionDuration ?? "24h",
      appLauncherVisible: props.appLauncherVisible ?? true,
      logoUrl: props.logoUrl,
      createdAt: appData.created_at,
      updatedAt: appData.updated_at,
    }
  }
)

async function createAccessApplication(
  api: CloudflareApi,
  name: string,
  props: AccessApplicationProps
): Promise<AccessApplicationApiResponse> {
  return await extractResult<AccessApplicationApiResponse>(
    `create Access application "${name}"`,
    api.post(`/accounts/${api.accountId}/access/apps`, {
      name,
      domain: props.domain,
      type: props.applicationType ?? "self_hosted",
      session_duration: props.sessionDuration ?? "24h",
      app_launcher_visible: props.appLauncherVisible ?? true,
      logo_url: props.logoUrl,
    })
  )
}

async function getAccessApplication(
  api: CloudflareApi,
  applicationId: string
): Promise<AccessApplicationApiResponse> {
  return await extractResult<AccessApplicationApiResponse>(
    `get Access application "${applicationId}"`,
    api.get(`/accounts/${api.accountId}/access/apps/${applicationId}`)
  )
}

async function updateAccessApplication(
  api: CloudflareApi,
  applicationId: string,
  name: string,
  props: AccessApplicationProps
): Promise<AccessApplicationApiResponse> {
  return await extractResult<AccessApplicationApiResponse>(
    `update Access application "${applicationId}"`,
    api.put(`/accounts/${api.accountId}/access/apps/${applicationId}`, {
      name,
      domain: props.domain,
      type: props.applicationType ?? "self_hosted",
      session_duration: props.sessionDuration ?? "24h",
      app_launcher_visible: props.appLauncherVisible ?? true,
      logo_url: props.logoUrl,
    })
  )
}

async function deleteAccessApplication(
  api: CloudflareApi,
  applicationId: string
): Promise<void> {
  const response = await api.delete(
    `/accounts/${api.accountId}/access/apps/${applicationId}`
  )

  if (!response.ok && response.status !== 404) {
    throw new CloudflareApiError(
      `Failed to delete Access application "${applicationId}"`,
      response
    )
  }
}

async function findAccessApplicationByDomain(
  api: CloudflareApi,
  domain: string
): Promise<{ id: string } | null> {
  const result = await extractResult<AccessApplicationApiResponse[]>(
    "list Access applications",
    api.get(`/accounts/${api.accountId}/access/apps`)
  )

  const match = result.find(
    (app: AccessApplicationApiResponse) => app.domain === domain
  )
  return match ? { id: match.id } : null
}

export type AccessSelector =
  | { email: { email: string } }
  | { email_domain: { domain: string } }
  | { everyone: Record<string, never> }
  | { ip: { ip: string } }
  | { country: { country_code: string } }
  | { github_organization: { name: string; teams?: string[] } }

export interface AccessPolicyProps extends CloudflareApiOptions {
  applicationId: string
  name?: string
  decision: "allow" | "deny" | "non_identity" | "bypass"
  precedence?: number
  include: AccessSelector[]
  exclude?: AccessSelector[]
  require?: AccessSelector[]
  sessionDuration?: string
  adopt?: boolean
  delete?: boolean
}

export interface AccessPolicy
  extends Omit<AccessPolicyProps, "delete" | "adopt"> {
  resourceType: "access_policy"
  id: string
  createdAt: string
  updatedAt: string
}

interface AccessPolicyApiResponse {
  id: string
  name: string
  decision: string
  precedence: number
  include: AccessSelector[]
  exclude: AccessSelector[]
  require: AccessSelector[]
  session_duration?: string
  created_at: string
  updated_at: string
}

export function AccessPolicy(
  id: string,
  props: AccessPolicyProps
): Promise<AccessPolicy> {
  return _AccessPolicy(id, props)
}

const _AccessPolicy = Resource(
  "cloudflare::AccessPolicy",
  async function (
    this: Context<AccessPolicy>,
    id: string,
    props: AccessPolicyProps
  ): Promise<AccessPolicy> {
    const policyName =
      props.name ?? this.output?.name ?? this.scope.createPhysicalName(id)

    const api = await createCloudflareApi(props)

    if (this.phase === "delete") {
      if (props.delete !== false && this.output?.id) {
        await deleteAccessPolicy(api, props.applicationId, this.output.id)
      }
      return this.destroy()
    }

    let policyData: AccessPolicyApiResponse

    if (this.phase === "create" || !this.output?.id) {
      policyData = await createAccessPolicy(
        api,
        props.applicationId,
        policyName,
        props
      )
    } else {
      policyData = await updateAccessPolicy(
        api,
        props.applicationId,
        this.output.id,
        policyName,
        props
      )
    }

    return {
      resourceType: "access_policy",
      id: policyData.id,
      applicationId: props.applicationId,
      name: policyName,
      decision: props.decision,
      precedence: props.precedence ?? policyData.precedence,
      include: props.include,
      exclude: props.exclude,
      require: props.require,
      sessionDuration: props.sessionDuration,
      createdAt: policyData.created_at,
      updatedAt: policyData.updated_at,
    }
  }
)

async function createAccessPolicy(
  api: CloudflareApi,
  applicationId: string,
  name: string,
  props: AccessPolicyProps
): Promise<AccessPolicyApiResponse> {
  return await extractResult<AccessPolicyApiResponse>(
    `create Access policy "${name}"`,
    api.post(
      `/accounts/${api.accountId}/access/apps/${applicationId}/policies`,
      {
        name,
        decision: props.decision,
        precedence: props.precedence ?? 1,
        include: props.include,
        exclude: props.exclude ?? [],
        require: props.require ?? [],
        session_duration: props.sessionDuration,
      }
    )
  )
}

async function updateAccessPolicy(
  api: CloudflareApi,
  applicationId: string,
  policyId: string,
  name: string,
  props: AccessPolicyProps
): Promise<AccessPolicyApiResponse> {
  return await extractResult<AccessPolicyApiResponse>(
    `update Access policy "${policyId}"`,
    api.put(
      `/accounts/${api.accountId}/access/apps/${applicationId}/policies/${policyId}`,
      {
        name,
        decision: props.decision,
        precedence: props.precedence ?? 1,
        include: props.include,
        exclude: props.exclude ?? [],
        require: props.require ?? [],
        session_duration: props.sessionDuration,
      }
    )
  )
}

async function deleteAccessPolicy(
  api: CloudflareApi,
  applicationId: string,
  policyId: string
): Promise<void> {
  const response = await api.delete(
    `/accounts/${api.accountId}/access/apps/${applicationId}/policies/${policyId}`
  )

  if (!response.ok && response.status !== 404) {
    throw new CloudflareApiError(
      `Failed to delete Access policy "${policyId}"`,
      response
    )
  }
}
