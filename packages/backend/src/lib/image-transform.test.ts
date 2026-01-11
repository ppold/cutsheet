import { describe, expect, it, vi } from "vitest"
import type { ImagesService } from "#lib/images"
import {
  generateImageHash,
  generateLqip,
  resizeImage,
  transformImage,
} from "./image-transform"

const HEX_PATTERN = /^[a-f0-9]+$/
const DATA_URL_PATTERN = /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/

function toArrayBuffer(data: string): ArrayBuffer {
  const encoded = new TextEncoder().encode(data)
  return encoded.buffer.slice(
    encoded.byteOffset,
    encoded.byteOffset + encoded.byteLength
  ) as ArrayBuffer
}

function createMockImagesService(
  returnBuffer?: ArrayBuffer
): ImagesService & { transform: ReturnType<typeof vi.fn> } {
  const transform = vi.fn((input: ArrayBuffer) =>
    Promise.resolve(returnBuffer ?? input)
  )
  return { transform }
}

describe("generateImageHash", () => {
  it("generates hash of specified length", async () => {
    const buffer = toArrayBuffer("test data")
    const hash = await generateImageHash(buffer, 8)
    expect(hash).toHaveLength(8)
  })

  it("generates lowercase hex characters only", async () => {
    const buffer = toArrayBuffer("test data")
    const hash = await generateImageHash(buffer, 8)
    expect(hash).toMatch(HEX_PATTERN)
  })

  it("same input produces same hash", async () => {
    const hash1 = await generateImageHash(toArrayBuffer("test data"), 8)
    const hash2 = await generateImageHash(toArrayBuffer("test data"), 8)
    expect(hash1).toBe(hash2)
  })

  it("different input produces different hash", async () => {
    const hash1 = await generateImageHash(toArrayBuffer("test data 1"), 8)
    const hash2 = await generateImageHash(toArrayBuffer("test data 2"), 8)
    expect(hash1).not.toBe(hash2)
  })

  it("empty buffer produces valid hash", async () => {
    const buffer = new ArrayBuffer(0)
    const hash = await generateImageHash(buffer, 8)
    expect(hash).toHaveLength(8)
    expect(hash).toMatch(HEX_PATTERN)
  })

  it("binary data produces valid hash", async () => {
    const bytes = new Uint8Array([0x00, 0xff, 0x12, 0xab])
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer
    const hash = await generateImageHash(buffer, 8)
    expect(hash).toHaveLength(8)
    expect(hash).toMatch(HEX_PATTERN)
  })

  it("respects different hash lengths", async () => {
    const buffer = toArrayBuffer("test data")
    const hash16 = await generateImageHash(buffer, 16)
    const hash32 = await generateImageHash(buffer, 32)
    expect(hash16).toHaveLength(16)
    expect(hash32).toHaveLength(32)
  })
})

describe("transformImage", () => {
  it("transforms with correct size", async () => {
    const images = createMockImagesService()
    const input = toArrayBuffer("test image data")

    await transformImage(
      images,
      input,
      { size: 128, quality: 80 },
      "image/webp"
    )

    expect(images.transform).toHaveBeenCalledWith(
      input,
      expect.objectContaining({ width: 128, height: 128, fit: "cover" }),
      expect.objectContaining({ format: "image/webp" })
    )
  })

  it("transforms with avif format", async () => {
    const images = createMockImagesService()
    const input = toArrayBuffer("test image data")

    await transformImage(
      images,
      input,
      { size: 512, quality: 85 },
      "image/avif"
    )

    expect(images.transform).toHaveBeenCalledWith(
      input,
      expect.objectContaining({ width: 512, height: 512, fit: "cover" }),
      expect.objectContaining({ format: "image/avif" })
    )
  })

  it("returns transformed buffer", async () => {
    const outputBuffer = toArrayBuffer("transformed")
    const images = createMockImagesService(outputBuffer)
    const input = toArrayBuffer("original")

    const result = await transformImage(
      images,
      input,
      { size: 64, quality: 78 },
      "image/webp"
    )

    expect(result).toBe(outputBuffer)
  })
})

describe("generateLqip", () => {
  it("returns data URL with webp mime type", async () => {
    const images = createMockImagesService()
    const input = toArrayBuffer("test")

    const result = await generateLqip(images, input, 20, 30)

    expect(result).toMatch(DATA_URL_PATTERN)
  })

  it("transforms with specified size and quality", async () => {
    const images = createMockImagesService()
    const input = toArrayBuffer("test")

    await generateLqip(images, input, 20, 30)

    expect(images.transform).toHaveBeenCalledWith(
      input,
      expect.objectContaining({ width: 20, height: 20, fit: "cover" }),
      expect.objectContaining({ format: "image/webp", quality: 30 })
    )
  })

  it("encodes buffer as base64", async () => {
    const testData = "hello world"
    const outputBuffer = toArrayBuffer(testData)
    const images = createMockImagesService(outputBuffer)

    const result = await generateLqip(images, toArrayBuffer("input"), 20, 30)

    const base64Part = result.split(",")[1] ?? ""
    const decoded = atob(base64Part)
    expect(decoded).toBe(testData)
  })
})

describe("resizeImage", () => {
  it("transforms with scale-down fit to constrain dimensions", async () => {
    const images = createMockImagesService()
    const input = toArrayBuffer("large image")

    await resizeImage(images, input, 2048)

    expect(images.transform).toHaveBeenCalledWith(
      input,
      expect.objectContaining({ width: 2048, height: 2048, fit: "cover" }),
      expect.objectContaining({ format: "image/webp" })
    )
  })

  it("uses custom quality when specified", async () => {
    const images = createMockImagesService()
    const input = toArrayBuffer("large image")

    await resizeImage(images, input, 2048, 85)

    expect(images.transform).toHaveBeenCalledWith(
      input,
      expect.anything(),
      expect.objectContaining({ quality: 85 })
    )
  })

  it("returns transformed buffer", async () => {
    const outputBuffer = toArrayBuffer("resized")
    const images = createMockImagesService(outputBuffer)

    const result = await resizeImage(images, toArrayBuffer("original"), 2048)

    expect(result).toBe(outputBuffer)
  })
})
