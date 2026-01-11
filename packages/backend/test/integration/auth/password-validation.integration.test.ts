import { SELF } from "cloudflare:test"
import { describe, expect, it } from "vitest"
import { TEST_ORIGIN } from "../../client"

interface ErrorResponse {
  message?: string
}

async function signUp(
  data: { name: string; email: string; password: string },
  headers: Record<string, string> = {}
): Promise<{ response: Response; data: ErrorResponse | null }> {
  const response = await SELF.fetch(`${TEST_ORIGIN}/api/auth/sign-up/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: TEST_ORIGIN,
      ...headers,
    },
    body: JSON.stringify(data),
  })
  return {
    response,
    data: (await response.json().catch(() => null)) as ErrorResponse | null,
  }
}

describe("Password validation", () => {
  describe("length validation", () => {
    it("rejects passwords shorter than 8 characters", async () => {
      const { response, data } = await signUp({
        name: "Test",
        email: `short-${crypto.randomUUID()}@example.com`,
        password: "Short1!",
      })

      expect(response.status).toBe(400)
      expect(data?.message).toContain("at least 8 characters")
    })

    it("rejects passwords longer than 128 characters", async () => {
      const longPassword = `${"A".repeat(129)}1!`
      const { response, data } = await signUp({
        name: "Test",
        email: `long-${crypto.randomUUID()}@example.com`,
        password: longPassword,
      })

      expect(response.status).toBe(400)
      expect(data?.message).toContain("cannot exceed 128 characters")
    })

    it("accepts passwords within valid length", async () => {
      const { response } = await signUp({
        name: "Test",
        email: `valid-${crypto.randomUUID()}@example.com`,
        password: "validpassword123",
      })

      expect(response.status).toBe(200)
    })
  })

  describe("leaked credential header check", () => {
    it("rejects when Exposed-Credential-Check header is 4 (password leaked)", async () => {
      const { response, data } = await signUp(
        {
          name: "Test",
          email: `leaked-pw-${crypto.randomUUID()}@example.com`,
          password: "validpassword123",
        },
        { "Exposed-Credential-Check": "4" }
      )

      expect(response.status).toBe(400)
      expect(data?.message).toContain("password has appeared in data breaches")
    })

    it("rejects when Exposed-Credential-Check header is 1 (combo leaked)", async () => {
      const { response, data } = await signUp(
        {
          name: "Test",
          email: `leaked-combo-${crypto.randomUUID()}@example.com`,
          password: "validpassword123",
        },
        { "Exposed-Credential-Check": "1" }
      )

      expect(response.status).toBe(400)
      expect(data?.message).toContain(
        "email and password combination was found in a data breach"
      )
    })

    it("ignores Exposed-Credential-Check header value 2 (username only)", async () => {
      const { response } = await signUp(
        {
          name: "Test",
          email: `leaked-user-${crypto.randomUUID()}@example.com`,
          password: "validpassword123",
        },
        { "Exposed-Credential-Check": "2" }
      )

      expect(response.status).toBe(200)
    })

    it("handles missing Exposed-Credential-Check header gracefully", async () => {
      const { response } = await signUp({
        name: "Test",
        email: `no-header-${crypto.randomUUID()}@example.com`,
        password: "validpassword123",
      })

      expect(response.status).toBe(200)
    })
  })
})
