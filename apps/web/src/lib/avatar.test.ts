import { describe, expect, it } from "vitest"
import {
  createBlurredPlaceholder,
  getAvatarSizeClass,
  getAvatarUrl,
} from "./avatar"

const PRODUCTION_DOMAIN = "example.com"

const SVG_DATA_URL_PATTERN = /^data:image\/svg\+xml,/

describe("getAvatarUrl", () => {
  const userId = "usr_abc123"

  it("returns custom avatar URL when avatarHash is present", () => {
    const url = getAvatarUrl({
      userId,
      avatarHash: "abcd1234",
      avatarOrigin: null,
      oauthImage: null,
      size: "md",
    })

    expect(url).toBe("/api/avatar/usr_abc123/abcd1234/avatar-128")
  })

  it("returns oauth image URL when no avatarHash but oauthImage exists", () => {
    const oauthImage = "https://oauth.example.com/photo.jpg"
    const url = getAvatarUrl({
      userId,
      avatarHash: null,
      avatarOrigin: null,
      oauthImage,
      size: "md",
    })

    expect(url).toBe(oauthImage)
  })

  it("returns null when neither avatarHash nor oauthImage exists", () => {
    const url = getAvatarUrl({
      userId,
      avatarHash: null,
      avatarOrigin: null,
      oauthImage: null,
      size: "md",
    })

    expect(url).toBeNull()
  })

  it("prefers avatarHash over oauthImage", () => {
    const url = getAvatarUrl({
      userId,
      avatarHash: "abcd1234",
      avatarOrigin: null,
      oauthImage: "https://oauth.example.com/photo.jpg",
      size: "md",
    })

    expect(url).toBe("/api/avatar/usr_abc123/abcd1234/avatar-128")
  })

  it.each([
    ["xs", "avatar-64"],
    ["sm", "avatar-64"],
    ["md", "avatar-128"],
    ["lg", "avatar-256"],
    ["xl", "avatar-512"],
  ] as const)("uses correct variant for size %s", (size, expectedVariant) => {
    const url = getAvatarUrl({
      userId,
      avatarHash: "abcd1234",
      avatarOrigin: null,
      oauthImage: null,
      size,
    })

    expect(url).toContain(expectedVariant)
  })

  it("returns absolute URL when avatarOrigin differs from current host", () => {
    const url = getAvatarUrl({
      userId,
      avatarHash: "abcd1234",
      avatarOrigin: PRODUCTION_DOMAIN,
      oauthImage: null,
      size: "md",
    })

    expect(url).toBe(
      `https://${PRODUCTION_DOMAIN}/api/avatar/usr_abc123/abcd1234/avatar-128`
    )
  })

  it("returns relative URL when avatarOrigin matches current host", () => {
    const url = getAvatarUrl({
      userId,
      avatarHash: "abcd1234",
      avatarOrigin: "localhost:3000",
      oauthImage: null,
      size: "md",
    })

    expect(url).toBe("/api/avatar/usr_abc123/abcd1234/avatar-128")
  })
})

describe("getAvatarSizeClass", () => {
  it.each([
    ["xs", "size-6"],
    ["sm", "size-8"],
    ["md", "size-12"],
    ["lg", "size-24"],
    ["xl", "size-48"],
  ] as const)("returns %s class for size %s", (size, expectedClass) => {
    expect(getAvatarSizeClass(size)).toBe(expectedClass)
  })
})

describe("createBlurredPlaceholder", () => {
  const base64DataUrl = "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoA"

  it("wraps base64 in SVG with blur filter", () => {
    const result = createBlurredPlaceholder(base64DataUrl)

    expect(result).toMatch(SVG_DATA_URL_PATTERN)
    expect(result).toContain("feGaussianBlur")
    expect(result).toContain(encodeURIComponent(base64DataUrl))
  })

  it("returns a valid data URL", () => {
    const result = createBlurredPlaceholder(base64DataUrl)

    expect(result.startsWith("data:image/svg+xml,")).toBe(true)
  })

  it("preserves the original image reference", () => {
    const result = createBlurredPlaceholder(base64DataUrl)
    const decoded = decodeURIComponent(
      result.replace("data:image/svg+xml,", "")
    )

    expect(decoded).toContain(base64DataUrl)
  })
})
