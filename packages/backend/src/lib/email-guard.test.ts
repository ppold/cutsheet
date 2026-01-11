import { env as baseEnv } from "cloudflare:test"
import type { DurableObjectNamespace } from "@cloudflare/workers-types"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { EmailGuardStub } from "./email-guard"

const env = baseEnv as typeof baseEnv & {
  EMAIL_GUARD: DurableObjectNamespace
}

function getEmailGuard(name = "test"): EmailGuardStub {
  const id = env.EMAIL_GUARD.idFromName(name)
  return env.EMAIL_GUARD.get(id) as unknown as EmailGuardStub
}

describe("EmailGuard", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2025-01-15T12:00:00Z"))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe("checkEmail", () => {
    it("allows request when under limits", async () => {
      const guard = getEmailGuard("test-allow")
      await guard.configure({ dailyCap: 2000, hourlyCap: 500 })

      const result = await guard.checkEmail("user@example.com")

      expect(result.allowed).toBe(true)
    })

    it("rate limits same email within period", async () => {
      const guard = getEmailGuard("test-rate-limit")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 500,
        rateLimitPeriodMs: 60_000,
      })

      const first = await guard.checkEmail("same@example.com")
      expect(first.allowed).toBe(true)

      const second = await guard.checkEmail("same@example.com")
      expect(second.allowed).toBe(false)
      expect(second.reason).toContain("wait")
    })

    it("allows different emails in same period", async () => {
      const guard = getEmailGuard("test-different-emails")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 500,
        rateLimitPeriodMs: 60_000,
      })

      const first = await guard.checkEmail("user1@example.com")
      expect(first.allowed).toBe(true)

      const second = await guard.checkEmail("user2@example.com")
      expect(second.allowed).toBe(true)
    })

    it("allows same email after rate limit period expires", async () => {
      const guard = getEmailGuard("test-rate-limit-expires")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 500,
        rateLimitPeriodMs: 60_000,
      })

      const first = await guard.checkEmail("user@example.com")
      expect(first.allowed).toBe(true)

      vi.advanceTimersByTime(60_001)

      const second = await guard.checkEmail("user@example.com")
      expect(second.allowed).toBe(true)
    })

    it("skips rate limit when option is set", async () => {
      const guard = getEmailGuard("test-skip-rate-limit")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 500,
        rateLimitPeriodMs: 60_000,
      })

      const first = await guard.checkEmail("user@example.com")
      expect(first.allowed).toBe(true)

      const second = await guard.checkEmail("user@example.com", {
        skipRateLimit: true,
      })
      expect(second.allowed).toBe(true)
    })

    it("trips when daily cap exceeded", async () => {
      const guard = getEmailGuard("test-daily-cap")
      await guard.configure({ dailyCap: 3, hourlyCap: 500 })

      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com")
      await guard.checkEmail("user3@example.com")
      const result = await guard.checkEmail("user4@example.com")

      expect(result.allowed).toBe(false)
      expect(result.state).toBe("open")
    })

    it("trips when hourly cap exceeded", async () => {
      const guard = getEmailGuard("test-hourly-cap")
      await guard.configure({ dailyCap: 2000, hourlyCap: 2 })

      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com")
      const result = await guard.checkEmail("user3@example.com")

      expect(result.allowed).toBe(false)
      expect(result.state).toBe("open")
    })

    it("blocks requests while circuit is open", async () => {
      const guard = getEmailGuard("test-open-block")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 1,
        recoveryTimeoutMs: 60_000,
      })

      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com") // This trips it

      const result = await guard.checkEmail("user3@example.com")

      expect(result.allowed).toBe(false)
      expect(result.state).toBe("open")
    })

    it("transitions to half-open after recovery timeout", async () => {
      const guard = getEmailGuard("test-half-open")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 3,
        recoveryTimeoutMs: 60_000,
      })

      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com")
      await guard.checkEmail("user3@example.com")

      const beforeTimeout = await guard.checkEmail("user4@example.com")
      expect(beforeTimeout.allowed).toBe(false)
      expect(beforeTimeout.state).toBe("open")

      vi.advanceTimersByTime(3_600_001)

      const afterTimeout = await guard.checkEmail("user5@example.com")
      expect(afterTimeout.allowed).toBe(true)
    })

    it("closes circuit after successful half-open request", async () => {
      const guard = getEmailGuard("test-half-open-close")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 3,
        recoveryTimeoutMs: 60_000,
      })

      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com")
      await guard.checkEmail("user3@example.com")

      vi.advanceTimersByTime(3_600_001)

      const halfOpenResult = await guard.checkEmail("user4@example.com")
      expect(halfOpenResult.allowed).toBe(true)

      const stats = await guard.getStats()
      expect(stats.state).toBe("closed")
    })
  })

  describe("getStats", () => {
    it("returns current state and counts", async () => {
      const guard = getEmailGuard("test-stats")
      await guard.configure({ dailyCap: 2000, hourlyCap: 500 })

      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com")

      const stats = await guard.getStats()

      expect(stats.state).toBe("closed")
      expect(stats.dailyCount).toBe(2)
      expect(stats.hourlyCount).toBe(2)
      expect(stats.config.dailyCap).toBe(2000)
    })

    it("reflects configured caps", async () => {
      const guard = getEmailGuard("test-stats-caps")
      await guard.configure({ dailyCap: 100, hourlyCap: 10 })

      const stats = await guard.getStats()

      expect(stats.config.dailyCap).toBe(100)
      expect(stats.config.hourlyCap).toBe(10)
    })
  })

  describe("reset", () => {
    it("resets state to closed", async () => {
      const guard = getEmailGuard("test-reset")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 1,
        recoveryTimeoutMs: 300_000,
      })

      // Trip the breaker
      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com")

      // Verify it's open
      const beforeReset = await guard.getStats()
      expect(beforeReset.state).toBe("open")

      // Reset
      await guard.reset()

      // Verify it's closed
      const afterReset = await guard.getStats()
      expect(afterReset.state).toBe("closed")
    })
  })

  describe("configure", () => {
    it("updates config partially", async () => {
      const guard = getEmailGuard("test-config-partial")
      await guard.configure({ dailyCap: 5000 })

      const stats = await guard.getStats()
      expect(stats.config.dailyCap).toBe(5000)
      expect(stats.config.hourlyCap).toBe(5000) // Default
    })

    it("updates multiple config values", async () => {
      const guard = getEmailGuard("test-config-multiple")
      await guard.configure({
        dailyCap: 1000,
        hourlyCap: 100,
        recoveryTimeoutMs: 60_000,
      })

      const stats = await guard.getStats()
      expect(stats.config.dailyCap).toBe(1000)
      expect(stats.config.hourlyCap).toBe(100)
      expect(stats.config.recoveryTimeoutMs).toBe(60_000)
    })
  })

  describe("cleanupStaleKeys", () => {
    it("deletes stale hourly keys older than retention period", async () => {
      const guard = getEmailGuard("test-cleanup-hourly")
      await guard.configure({ dailyCap: 2000, hourlyCap: 500 })

      await guard.checkEmail("user@example.com")

      vi.advanceTimersByTime(49 * 60 * 60 * 1000)

      const deletedCount = await guard.cleanupStaleKeys()

      expect(deletedCount).toBeGreaterThanOrEqual(1)
    })

    it("deletes stale daily keys older than retention period", async () => {
      const guard = getEmailGuard("test-cleanup-daily")
      await guard.configure({ dailyCap: 2000, hourlyCap: 500 })

      await guard.checkEmail("user@example.com")

      vi.advanceTimersByTime(8 * 24 * 60 * 60 * 1000)

      const deletedCount = await guard.cleanupStaleKeys()

      expect(deletedCount).toBeGreaterThanOrEqual(1)
    })

    it("does not delete fresh keys", async () => {
      const guard = getEmailGuard("test-cleanup-fresh")
      await guard.configure({ dailyCap: 2000, hourlyCap: 500 })

      await guard.checkEmail("user@example.com")

      const deletedCount = await guard.cleanupStaleKeys()

      expect(deletedCount).toBe(0)

      const stats = await guard.getStats()
      expect(stats.hourlyCount).toBe(1)
      expect(stats.dailyCount).toBe(1)
    })

    it("cleans up stale rate limit keys", async () => {
      const guard = getEmailGuard("test-cleanup-ratelimit")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 500,
        rateLimitPeriodMs: 60_000,
      })

      await guard.checkEmail("user@example.com")

      // Advance past 2x the rate limit period (cleanup threshold)
      vi.advanceTimersByTime(120_001)

      const deletedCount = await guard.cleanupStaleKeys()

      // Should have cleaned up the rate limit key
      expect(deletedCount).toBeGreaterThanOrEqual(1)
    })
  })

  describe("storage persistence", () => {
    it("persists state across calls", async () => {
      const guard = getEmailGuard("test-persistence")
      await guard.configure({
        dailyCap: 2000,
        hourlyCap: 1,
        recoveryTimeoutMs: 300_000,
      })

      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com") // Trips it

      // Get a fresh reference (same DO instance due to same name)
      const guard2 = getEmailGuard("test-persistence")
      await guard2.configure({
        dailyCap: 2000,
        hourlyCap: 1,
        recoveryTimeoutMs: 300_000,
      })
      const result = await guard2.checkEmail("user3@example.com")

      expect(result.allowed).toBe(false)
      expect(result.state).toBe("open")
    })

    it("persists counts across calls", async () => {
      const guard = getEmailGuard("test-count-persistence")
      await guard.configure({ dailyCap: 2000, hourlyCap: 500 })

      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com")

      // Get a fresh reference
      const guard2 = getEmailGuard("test-count-persistence")
      const stats = await guard2.getStats()

      expect(stats.dailyCount).toBe(2)
      expect(stats.hourlyCount).toBe(2)
    })
  })

  describe("concurrent access", () => {
    it("serializes concurrent checkEmail calls correctly", async () => {
      const guard = getEmailGuard("test-concurrent")
      await guard.configure({ dailyCap: 100, hourlyCap: 100 })

      // Use different emails to avoid rate limiting
      const concurrentCalls = Array.from({ length: 10 }, (_, i) =>
        guard.checkEmail(`user${i}@example.com`)
      )
      const settled = await Promise.allSettled(concurrentCalls)

      const fulfilled = settled.filter(
        (
          r
        ): r is PromiseFulfilledResult<
          Awaited<ReturnType<typeof guard.checkEmail>>
        > => r.status === "fulfilled"
      )
      const rejected = settled.filter((r) => r.status === "rejected")

      expect(rejected).toHaveLength(0)
      expect(fulfilled).toHaveLength(10)

      const allowedCount = fulfilled.filter((r) => r.value.allowed).length
      expect(allowedCount).toBe(10)

      const stats = await guard.getStats()
      expect(stats.dailyCount).toBe(10)
      expect(stats.hourlyCount).toBe(10)
    })

    it("handles concurrent calls near cap boundary", async () => {
      const guard = getEmailGuard("test-concurrent-cap")
      await guard.configure({ dailyCap: 5, hourlyCap: 100 })

      await guard.checkEmail("user1@example.com")
      await guard.checkEmail("user2@example.com")
      await guard.checkEmail("user3@example.com")

      // Use different emails to avoid rate limiting
      const concurrentCalls = Array.from({ length: 5 }, (_, i) =>
        guard.checkEmail(`concurrent${i}@example.com`)
      )
      const settled = await Promise.allSettled(concurrentCalls)

      const fulfilled = settled.filter(
        (
          r
        ): r is PromiseFulfilledResult<
          Awaited<ReturnType<typeof guard.checkEmail>>
        > => r.status === "fulfilled"
      )
      const rejected = settled.filter((r) => r.status === "rejected")

      expect(rejected).toHaveLength(0)
      expect(fulfilled).toHaveLength(5)

      const allowedCount = fulfilled.filter((r) => r.value.allowed).length
      const rejectedCount = fulfilled.filter((r) => !r.value.allowed).length

      expect(allowedCount).toBe(2)
      expect(rejectedCount).toBe(3)

      const stats = await guard.getStats()
      expect(stats.state).toBe("open")
    })
  })
})
