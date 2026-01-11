import type { ImageConstraints } from "@cutsheet/core/shared/image.schema"
import { describe, expect, it } from "vitest"
import { createTestPng } from "../../test/client"
import {
  getImageDimensions,
  isAnimatedGif,
  validateImageDimensions,
  validateImageFile,
  validateMagicBytes,
} from "./image-validation"

function createBufferWithMagic(magic: number[], size = 1000): ArrayBuffer {
  const arr = new Uint8Array(size)
  arr.set(magic)
  return arr.buffer as ArrayBuffer
}

const TEST_CONSTRAINTS: ImageConstraints = {
  maxFileSize: 5 * 1024 * 1024,
  minDimensions: 200,
  maxDimensions: 2048,
  acceptedMimeTypes: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/heic",
    "image/heif",
    "image/avif",
  ],
  allowAnimated: false,
}

describe("validateImageFile", () => {
  it("accepts valid JPEG", () => {
    const buffer = createBufferWithMagic([0xff, 0xd8, 0xff])
    const result = validateImageFile(buffer, "image/jpeg", TEST_CONSTRAINTS)
    expect(result.valid).toBe(true)
  })

  it("accepts valid PNG", () => {
    const buffer = createBufferWithMagic([0x89, 0x50, 0x4e, 0x47])
    const result = validateImageFile(buffer, "image/png", TEST_CONSTRAINTS)
    expect(result.valid).toBe(true)
  })

  it("accepts valid WebP", () => {
    const buffer = createBufferWithMagic([0x52, 0x49, 0x46, 0x46])
    const result = validateImageFile(buffer, "image/webp", TEST_CONSTRAINTS)
    expect(result.valid).toBe(true)
  })

  it("rejects invalid mime type", () => {
    const buffer = new ArrayBuffer(1000)
    const result = validateImageFile(buffer, "text/plain", TEST_CONSTRAINTS)
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.error.code).toBe("INVALID_TYPE")
    }
  })

  it("rejects application/pdf", () => {
    const buffer = new ArrayBuffer(1000)
    const result = validateImageFile(
      buffer,
      "application/pdf",
      TEST_CONSTRAINTS
    )
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.error.code).toBe("INVALID_TYPE")
    }
  })

  it("rejects file over max size", () => {
    const buffer = createBufferWithMagic([0xff, 0xd8, 0xff], 6 * 1024 * 1024)
    const result = validateImageFile(buffer, "image/jpeg", TEST_CONSTRAINTS)
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.error.code).toBe("FILE_TOO_LARGE")
    }
  })

  it("accepts file exactly at max size limit", () => {
    const buffer = createBufferWithMagic([0xff, 0xd8, 0xff], 5 * 1024 * 1024)
    const result = validateImageFile(buffer, "image/jpeg", TEST_CONSTRAINTS)
    expect(result.valid).toBe(true)
  })

  it("rejects file with mismatched magic bytes", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    const result = validateImageFile(png.buffer, "image/jpeg", TEST_CONSTRAINTS)
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.error.code).toBe("INVALID_TYPE")
      expect(result.error.message).toContain("does not match")
    }
  })
})

describe("validateImageDimensions", () => {
  it("accepts 500x500", () => {
    const result = validateImageDimensions(500, 500, TEST_CONSTRAINTS)
    expect(result.valid).toBe(true)
  })

  it("accepts exactly min dimensions", () => {
    const result = validateImageDimensions(200, 200, TEST_CONSTRAINTS)
    expect(result.valid).toBe(true)
  })

  it("accepts exactly max dimensions", () => {
    const result = validateImageDimensions(2048, 2048, TEST_CONSTRAINTS)
    expect(result.valid).toBe(true)
  })

  it("rejects below minimum", () => {
    const result = validateImageDimensions(100, 100, TEST_CONSTRAINTS)
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.error.code).toBe("INVALID_DIMENSIONS")
    }
  })

  it("rejects above maximum", () => {
    const result = validateImageDimensions(3000, 3000, TEST_CONSTRAINTS)
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.error.code).toBe("INVALID_DIMENSIONS")
      expect(result.error.message).toContain("too large")
    }
  })

  it("rejects when only width is below minimum", () => {
    const result = validateImageDimensions(100, 500, TEST_CONSTRAINTS)
    expect(result.valid).toBe(false)
  })

  it("rejects when only height is below minimum", () => {
    const result = validateImageDimensions(500, 100, TEST_CONSTRAINTS)
    expect(result.valid).toBe(false)
  })

  it("rejects when only width is above maximum", () => {
    const result = validateImageDimensions(3000, 500, TEST_CONSTRAINTS)
    expect(result.valid).toBe(false)
  })

  it("rejects when only height is above maximum", () => {
    const result = validateImageDimensions(500, 3000, TEST_CONSTRAINTS)
    expect(result.valid).toBe(false)
  })
})

describe("getImageDimensions", () => {
  it("extracts PNG dimensions", () => {
    const png = createTestPng(256, 128)
    const dims = getImageDimensions(png)
    expect(dims).toEqual({ width: 256, height: 128 })
  })

  it("extracts GIF dimensions", () => {
    const gif = new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x40, 0x01, 0xf0, 0x00,
    ])
    const dims = getImageDimensions(gif.buffer)
    expect(dims).toEqual({ width: 320, height: 240 })
  })

  it("returns null for invalid data", () => {
    const buffer = new ArrayBuffer(100)
    const dims = getImageDimensions(buffer)
    expect(dims).toBeNull()
  })
})

describe("validateMagicBytes", () => {
  it("validates JPEG magic bytes", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0])
    expect(validateMagicBytes(jpeg.buffer, "image/jpeg")).toBe(true)
  })

  it("validates PNG magic bytes", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47])
    expect(validateMagicBytes(png.buffer, "image/png")).toBe(true)
  })

  it("validates GIF magic bytes", () => {
    const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38])
    expect(validateMagicBytes(gif.buffer, "image/gif")).toBe(true)
  })

  it("validates WebP magic bytes (RIFF header)", () => {
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46])
    expect(validateMagicBytes(webp.buffer, "image/webp")).toBe(true)
  })

  it("rejects mismatched MIME type and content", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47])
    expect(validateMagicBytes(png.buffer, "image/jpeg")).toBe(false)
  })

  it("rejects file claiming to be image but with text content", () => {
    const text = new TextEncoder().encode("not an image")
    expect(validateMagicBytes(text.buffer as ArrayBuffer, "image/png")).toBe(
      false
    )
  })

  it("allows unknown MIME types to pass", () => {
    const buffer = new ArrayBuffer(10)
    expect(validateMagicBytes(buffer, "image/bmp")).toBe(true)
  })

  it("validates HEIC magic bytes (ISOBMFF ftyp)", () => {
    const heic = new Uint8Array(12)
    heic[4] = 0x66
    heic[5] = 0x74
    heic[6] = 0x79
    heic[7] = 0x70
    expect(validateMagicBytes(heic.buffer, "image/heic")).toBe(true)
  })

  it("validates AVIF magic bytes (ISOBMFF ftyp)", () => {
    const avif = new Uint8Array(12)
    avif[4] = 0x66
    avif[5] = 0x74
    avif[6] = 0x79
    avif[7] = 0x70
    expect(validateMagicBytes(avif.buffer, "image/avif")).toBe(true)
  })

  it("rejects HEIC without ftyp marker", () => {
    const invalid = new Uint8Array(12)
    expect(validateMagicBytes(invalid.buffer, "image/heic")).toBe(false)
  })

  it("rejects ISOBMFF file too small", () => {
    const small = new Uint8Array(8)
    expect(validateMagicBytes(small.buffer, "image/heic")).toBe(false)
  })
})

describe("isAnimatedGif", () => {
  it("returns false for non-GIF (JPEG)", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0])
    expect(isAnimatedGif(jpeg.buffer)).toBe(false)
  })

  it("returns false for non-GIF (PNG)", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47])
    expect(isAnimatedGif(png.buffer)).toBe(false)
  })

  it("returns false for static GIF with single image", () => {
    const gif = new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00,
      0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x3b,
    ])
    expect(isAnimatedGif(gif.buffer)).toBe(false)
  })

  it("returns true for animated GIF with multiple frames", () => {
    const gif = new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00,
      0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x2c,
      0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x3b,
    ])
    expect(isAnimatedGif(gif.buffer)).toBe(true)
  })

  it("returns false for GIF87a header (static by convention)", () => {
    const gif = new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x37, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00,
      0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x3b,
    ])
    expect(isAnimatedGif(gif.buffer)).toBe(false)
  })
})
