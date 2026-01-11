import { DurableObject } from "cloudflare:workers"
import { getLogger } from "#lib/logger"

const logger = getLogger(["email", "guard"])

type CircuitState = "closed" | "open" | "half-open"

interface EmailGuardResult {
  allowed: boolean
  reason?: string
  state?: CircuitState
}

export interface EmailGuardConfig {
  dailyCap: number
  hourlyCap: number
  recoveryTimeoutMs: number
  rateLimitPeriodMs: number
}

export interface EmailGuardStub {
  checkEmail(
    email: string,
    options?: { skipRateLimit?: boolean }
  ): Promise<EmailGuardResult>
  configure(config: Partial<EmailGuardConfig>): Promise<void>
  getStats(): Promise<{
    state: CircuitState
    dailyCount: number
    hourlyCount: number
    config: EmailGuardConfig
  }>
  reset(): Promise<void>
  cleanupStaleKeys(): Promise<number>
}

export function getEmailGuardStub(
  namespace: DurableObjectNamespace | undefined
): EmailGuardStub | undefined {
  if (!namespace) {
    return undefined
  }
  const id = namespace.idFromName("global")
  return namespace.get(id) as unknown as EmailGuardStub
}

const STORAGE_KEYS = {
  STATE: "circuit:state",
  OPENED_AT: "circuit:openedAt",
  CONFIG: "circuit:config",
  TRIP_HOUR: "circuit:tripHour",
  TRIP_DAY: "circuit:tripDay",
} as const

const DEFAULT_CONFIG: EmailGuardConfig = {
  dailyCap: 50_000,
  hourlyCap: 5000,
  recoveryTimeoutMs: 300_000,
  rateLimitPeriodMs: 60_000,
}

const STALE_HOURLY_KEYS_RETENTION_HOURS = 48
const STALE_DAILY_KEYS_RETENTION_DAYS = 7
const CLEANUP_PROBABILITY = 0.01

export class EmailGuard extends DurableObject {
  private configCache: EmailGuardConfig | null = null

  private async getConfig(): Promise<EmailGuardConfig> {
    if (this.configCache) {
      return this.configCache
    }
    const stored = await this.ctx.storage.get<EmailGuardConfig>(
      STORAGE_KEYS.CONFIG
    )
    this.configCache = stored ?? DEFAULT_CONFIG
    return this.configCache
  }

  private getHourKey(): string {
    return `hour:${Math.floor(Date.now() / 3_600_000)}`
  }

  private getDayKey(): string {
    return `day:${new Date().toISOString().split("T")[0]}`
  }

  private getRateLimitKey(email: string): string {
    return `ratelimit:${email}`
  }

  private async getState(): Promise<CircuitState> {
    const state = await this.ctx.storage.get<CircuitState>(STORAGE_KEYS.STATE)
    return state ?? "closed"
  }

  private async setState(state: CircuitState): Promise<void> {
    await this.ctx.storage.put(STORAGE_KEYS.STATE, state)
  }

  private async getOpenedAt(): Promise<number> {
    const openedAt = await this.ctx.storage.get<number>(STORAGE_KEYS.OPENED_AT)
    return openedAt ?? 0
  }

  private async setOpenedAt(timestamp: number): Promise<void> {
    await this.ctx.storage.put(STORAGE_KEYS.OPENED_AT, timestamp)
  }

  async checkEmail(
    email: string,
    options?: { skipRateLimit?: boolean }
  ): Promise<EmailGuardResult> {
    const config = await this.getConfig()
    const now = Date.now()

    if (!options?.skipRateLimit) {
      const rateLimitKey = this.getRateLimitKey(email)
      const lastSent = await this.ctx.storage.get<number>(rateLimitKey)

      if (lastSent && now - lastSent < config.rateLimitPeriodMs) {
        const waitSeconds = Math.ceil(
          (config.rateLimitPeriodMs - (now - lastSent)) / 1000
        )
        logger.warn("Rate limited email: {email} wait={wait}s", {
          email,
          wait: waitSeconds,
        })
        return {
          allowed: false,
          reason: `Please wait ${waitSeconds} seconds before requesting another email`,
        }
      }
    }

    let state = await this.getState()

    if (state === "open") {
      const openedAt = await this.getOpenedAt()
      const recoveryTimeoutPassed = now - openedAt > config.recoveryTimeoutMs

      const [tripHour, tripDay] = await Promise.all([
        this.ctx.storage.get<string>(STORAGE_KEYS.TRIP_HOUR),
        this.ctx.storage.get<string>(STORAGE_KEYS.TRIP_DAY),
      ])
      const periodRolledOver =
        this.getHourKey() !== tripHour || this.getDayKey() !== tripDay

      if (recoveryTimeoutPassed || periodRolledOver) {
        state = "half-open"
        await this.setState(state)
      } else {
        return {
          allowed: false,
          state: "open",
          reason:
            "Email service is temporarily unavailable. Please try again later.",
        }
      }
    }

    const hourKey = this.getHourKey()
    const dayKey = this.getDayKey()

    const result = await this.ctx.storage.transaction(async (txn) => {
      const [hourlyRaw, dailyRaw] = await Promise.all([
        txn.get<number>(hourKey),
        txn.get<number>(dayKey),
      ])

      const hourlyCount = hourlyRaw ?? 0
      const dailyCount = dailyRaw ?? 0

      if (dailyCount >= config.dailyCap) {
        return { exceeded: "daily" as const, hourlyCount, dailyCount }
      }

      if (hourlyCount >= config.hourlyCap) {
        return { exceeded: "hourly" as const, hourlyCount, dailyCount }
      }

      const writes: Promise<void>[] = [
        txn.put(hourKey, hourlyCount + 1),
        txn.put(dayKey, dailyCount + 1),
      ]

      if (!options?.skipRateLimit) {
        writes.push(txn.put(this.getRateLimitKey(email), now))
      }

      if (state === "half-open") {
        writes.push(txn.put(STORAGE_KEYS.STATE, "closed" as CircuitState))
      }

      await Promise.all(writes)

      return { exceeded: null }
    })

    if (result.exceeded === "daily") {
      await this.tripBreaker(`Daily cap ${config.dailyCap} exceeded`)
      return {
        allowed: false,
        state: "open",
        reason:
          "Email service is temporarily unavailable. Please try again later.",
      }
    }

    if (result.exceeded === "hourly") {
      await this.tripBreaker(`Hourly cap ${config.hourlyCap} exceeded`)
      return {
        allowed: false,
        state: "open",
        reason:
          "Email service is temporarily unavailable. Please try again later.",
      }
    }

    if (Math.random() < CLEANUP_PROBABILITY) {
      this.scheduleCleanup()
    }

    return { allowed: true }
  }

  async getStats(): Promise<{
    state: CircuitState
    dailyCount: number
    hourlyCount: number
    config: EmailGuardConfig
  }> {
    const [state, hourlyRaw, dailyRaw, config] = await Promise.all([
      this.getState(),
      this.ctx.storage.get<number>(this.getHourKey()),
      this.ctx.storage.get<number>(this.getDayKey()),
      this.getConfig(),
    ])

    return {
      state,
      dailyCount: dailyRaw ?? 0,
      hourlyCount: hourlyRaw ?? 0,
      config,
    }
  }

  async reset(): Promise<void> {
    await Promise.all([this.setState("closed"), this.setOpenedAt(0)])
  }

  async configure(config: Partial<EmailGuardConfig>): Promise<void> {
    const current = await this.getConfig()
    const updated = { ...current, ...config }

    const hasChanges =
      updated.dailyCap !== current.dailyCap ||
      updated.hourlyCap !== current.hourlyCap ||
      updated.recoveryTimeoutMs !== current.recoveryTimeoutMs ||
      updated.rateLimitPeriodMs !== current.rateLimitPeriodMs

    if (hasChanges) {
      await this.ctx.storage.put(STORAGE_KEYS.CONFIG, updated)
      this.configCache = updated
    }
  }

  async cleanupStaleKeys(): Promise<number> {
    const allKeys = await this.ctx.storage.list()
    const now = Date.now()
    const currentHour = Math.floor(now / 3_600_000)
    const config = await this.getConfig()

    const keysToDelete = this.findStaleKeys(
      allKeys,
      now,
      currentHour,
      config.rateLimitPeriodMs
    )

    if (keysToDelete.length > 0) {
      await this.ctx.storage.delete(keysToDelete)
    }

    return keysToDelete.length
  }

  private findStaleKeys(
    allKeys: Map<string, unknown>,
    now: number,
    currentHour: number,
    rateLimitPeriodMs: number
  ): string[] {
    const keysToDelete: string[] = []

    for (const [key, value] of allKeys.entries()) {
      const isStale = this.checkKeyStale(
        key,
        value,
        now,
        currentHour,
        rateLimitPeriodMs
      )
      if (isStale) {
        keysToDelete.push(key)
      }
    }

    return keysToDelete
  }

  private checkKeyStale(
    key: string,
    value: unknown,
    now: number,
    currentHour: number,
    rateLimitPeriodMs: number
  ): boolean {
    if (key.startsWith("hour:")) {
      const hourNum = Number.parseInt(key.slice(5), 10)
      return (
        Number.isNaN(hourNum) ||
        currentHour - hourNum > STALE_HOURLY_KEYS_RETENTION_HOURS
      )
    }

    if (key.startsWith("day:")) {
      const keyDate = new Date(key.slice(4)).getTime()
      return (
        Number.isNaN(keyDate) ||
        now - keyDate > STALE_DAILY_KEYS_RETENTION_DAYS * 24 * 3_600_000
      )
    }

    if (key.startsWith("ratelimit:")) {
      const lastSent = value as number
      return Boolean(lastSent && now - lastSent > rateLimitPeriodMs * 2)
    }

    return false
  }

  private async tripBreaker(reason: string): Promise<void> {
    await Promise.all([
      this.setState("open"),
      this.setOpenedAt(Date.now()),
      this.ctx.storage.put(STORAGE_KEYS.TRIP_HOUR, this.getHourKey()),
      this.ctx.storage.put(STORAGE_KEYS.TRIP_DAY, this.getDayKey()),
    ])
    logger.error`Circuit breaker tripped: ${reason}`
  }

  private scheduleCleanup(): void {
    this.cleanupStaleKeys().catch((error: unknown) => {
      logger.error`Cleanup failed: ${error}`
    })
  }
}
