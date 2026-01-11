import { SELF } from "cloudflare:test"
import { describe, expect, it } from "vitest"
import {
  createAuthenticatedClient,
  createTestPng,
  TEST_ORIGIN,
  uploadAvatar,
} from "../../client"

const AVATAR_HASH_PATTERN = /^[a-f0-9]{8}$/
const AVATAR_PLACEHOLDER_PATTERN = /^data:image\/webp;base64,/
const IMAGE_CONTENT_TYPE_PATTERN = /^image\//

describe("Avatar API", () => {
  describe("GET /api/avatar", () => {
    it("returns empty avatar info for new user", async () => {
      const { client } = await createAuthenticatedClient("avatar-get")

      const data = await client.avatar.get()

      expect(data).toMatchObject({
        hasCustomAvatar: false,
        avatarHash: null,
        avatarPlaceholder: null,
      })
    })
  })

  describe("POST /api/avatar", () => {
    it("uploads avatar successfully", async () => {
      const { cookie } = await createAuthenticatedClient("avatar-upload")
      const png = createTestPng()

      const { response, data } = await uploadAvatar(cookie, png, "image/png")

      expect(response.status).toBe(200)
      expect(data).toMatchObject({
        avatarHash: expect.stringMatching(AVATAR_HASH_PATTERN),
        avatarPlaceholder: expect.stringMatching(AVATAR_PLACEHOLDER_PATTERN),
        avatarUrl: expect.stringContaining("/api/avatar/"),
      })
    })

    it("updates avatar info after upload", async () => {
      const { client, cookie } =
        await createAuthenticatedClient("avatar-verify")
      const png = createTestPng()

      const infoBefore = await client.avatar.get()
      expect(infoBefore.hasCustomAvatar).toBe(false)

      await uploadAvatar(cookie, png, "image/png")

      const infoAfter = await client.avatar.get()
      expect(infoAfter.hasCustomAvatar).toBe(true)
      expect(infoAfter.avatarHash).toMatch(AVATAR_HASH_PATTERN)
      expect(infoAfter.avatarPlaceholder).toMatch(AVATAR_PLACEHOLDER_PATTERN)
    })

    it("rejects invalid mime type", async () => {
      const { cookie } = await createAuthenticatedClient("avatar-invalid")
      const textFile = new TextEncoder().encode("not an image")

      const { response, data } = await uploadAvatar(
        cookie,
        textFile.buffer as ArrayBuffer,
        "text/plain"
      )

      expect(response.status).toBe(400)
      expect(data).toMatchObject({
        data: { code: "INVALID_TYPE" },
      })
    })

    it("rejects file over 5MB", async () => {
      const { cookie } = await createAuthenticatedClient("avatar-large")
      const largeFile = new ArrayBuffer(6 * 1024 * 1024)

      const { response, data } = await uploadAvatar(
        cookie,
        largeFile,
        "image/png"
      )

      expect(response.status).toBe(400)
      expect(data).toMatchObject({
        data: { code: "FILE_TOO_LARGE" },
      })
    })

    it("rejects image smaller than 200x200", async () => {
      const { cookie } = await createAuthenticatedClient("avatar-small")
      const smallPng = createTestPng(100, 100)

      const { response, data } = await uploadAvatar(
        cookie,
        smallPng,
        "image/png"
      )

      expect(response.status).toBe(400)
      expect(data).toMatchObject({
        data: { code: "INVALID_DIMENSIONS" },
      })
    })

    it("returns 429 when rate limit exceeded", async () => {
      const { cookie } = await createAuthenticatedClient("avatar-ratelimit")
      const png = createTestPng()

      const { response: firstResponse } = await uploadAvatar(
        cookie,
        png,
        "image/png"
      )
      expect(firstResponse.status).toBe(200)

      const formData = new FormData()
      formData.append("file", new Blob([png], { type: "image/png" }))
      const secondResponse = await SELF.fetch(`${TEST_ORIGIN}/api/avatar`, {
        method: "POST",
        headers: { Cookie: cookie, Origin: TEST_ORIGIN },
        body: formData,
      })

      expect(secondResponse.status).toBe(429)
      const errorData = (await secondResponse.json()) as {
        data: { retryAfter: number }
      }
      expect(errorData.data.retryAfter).toBeGreaterThan(0)
    })
  })

  describe("DELETE /api/avatar", () => {
    it("returns 204 even without avatar", async () => {
      const { client } = await createAuthenticatedClient("avatar-delete")

      await client.avatar.remove()
    })
  })

  describe("GET /api/avatar/{userId}/{hash}/{variant}", () => {
    it("serves avatar with correct cache headers", async () => {
      const { cookie, userId } = await createAuthenticatedClient("avatar-serve")
      const png = createTestPng()
      const { data } = await uploadAvatar(cookie, png, "image/png")

      const response = await SELF.fetch(
        `${TEST_ORIGIN}/api/avatar/${userId}/${data.avatarHash}/avatar-128`,
        { headers: { Origin: TEST_ORIGIN } }
      )

      expect(response.status).toBe(200)
      expect(response.headers.get("Content-Type")).toMatch(
        IMAGE_CONTENT_TYPE_PATTERN
      )
      expect(response.headers.get("Cache-Control")).toBe(
        "public, max-age=31536000, immutable"
      )
      expect(response.headers.get("Vary")).toBe("Accept")
    })

    it("returns 404 for non-existent avatar", async () => {
      const response = await SELF.fetch(
        `${TEST_ORIGIN}/api/avatar/user_00000000000000000000000000/abcd1234/avatar-128`,
        { headers: { Origin: TEST_ORIGIN } }
      )

      expect(response.status).toBe(404)
    })

    it("serves WebP by default", async () => {
      const { cookie, userId } = await createAuthenticatedClient("avatar-webp")
      const png = createTestPng()
      const { data } = await uploadAvatar(cookie, png, "image/png")

      const response = await SELF.fetch(
        `${TEST_ORIGIN}/api/avatar/${userId}/${data.avatarHash}/avatar-128`,
        { headers: { Origin: TEST_ORIGIN, Accept: "image/webp,*/*" } }
      )

      expect(response.status).toBe(200)
      expect(response.headers.get("Content-Type")).toBe("image/webp")
    })

    it("serves AVIF when Accept header includes it", async () => {
      const { cookie, userId } = await createAuthenticatedClient("avatar-avif")
      const png = createTestPng()
      const { data } = await uploadAvatar(cookie, png, "image/png")

      const response = await SELF.fetch(
        `${TEST_ORIGIN}/api/avatar/${userId}/${data.avatarHash}/avatar-128`,
        {
          headers: { Origin: TEST_ORIGIN, Accept: "image/avif,image/webp,*/*" },
        }
      )

      expect(response.status).toBe(200)
      expect(response.headers.get("Content-Type")).toBe("image/avif")
    })

    it("is publicly accessible without authentication", async () => {
      const { cookie, userId } =
        await createAuthenticatedClient("avatar-public")
      const png = createTestPng()
      const { data } = await uploadAvatar(cookie, png, "image/png")

      const response = await SELF.fetch(
        `${TEST_ORIGIN}/api/avatar/${userId}/${data.avatarHash}/avatar-128`,
        { headers: { Origin: TEST_ORIGIN } }
      )

      expect(response.status).toBe(200)
    })

    it("serves LQIP variant with same cache headers", async () => {
      const { cookie, userId } = await createAuthenticatedClient("avatar-lqip")
      const png = createTestPng()
      const { data } = await uploadAvatar(cookie, png, "image/png")

      const response = await SELF.fetch(
        `${TEST_ORIGIN}/api/avatar/${userId}/${data.avatarHash}/avatar-128-lqip`,
        { headers: { Origin: TEST_ORIGIN } }
      )

      expect(response.status).toBe(200)
      expect(response.headers.get("Content-Type")).toMatch(
        IMAGE_CONTENT_TYPE_PATTERN
      )
      expect(response.headers.get("Cache-Control")).toBe(
        "public, max-age=31536000, immutable"
      )
    })

    it("serves all LQIP variant sizes", async () => {
      const { cookie, userId } =
        await createAuthenticatedClient("avatar-lqip-sizes")
      const png = createTestPng()
      const { data } = await uploadAvatar(cookie, png, "image/png")

      const variants = [
        "avatar-64-lqip",
        "avatar-128-lqip",
        "avatar-256-lqip",
        "avatar-512-lqip",
      ]

      for (const variant of variants) {
        const response = await SELF.fetch(
          `${TEST_ORIGIN}/api/avatar/${userId}/${data.avatarHash}/${variant}`,
          { headers: { Origin: TEST_ORIGIN } }
        )

        expect(response.status).toBe(200)
      }
    })
  })
})
