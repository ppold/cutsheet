import type { ImagesService } from "#lib/images"

type ImageFormat = "image/webp" | "image/avif"

export interface ImageVariantConfig {
  size: number
  quality: number
}

export async function transformImage(
  images: ImagesService,
  original: ArrayBuffer,
  config: ImageVariantConfig,
  format: ImageFormat
): Promise<ArrayBuffer> {
  return await images.transform(
    original,
    { width: config.size, height: config.size, fit: "cover", gravity: "face" },
    { format, quality: config.quality }
  )
}

export async function generateLqip(
  images: ImagesService,
  original: ArrayBuffer,
  size: number,
  quality: number
): Promise<string> {
  const buffer = await images.transform(
    original,
    {
      width: size,
      height: size,
      fit: "cover",
      gravity: "face",
    },
    { format: "image/webp", quality }
  )

  const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)))
  return `data:image/webp;base64,${base64}`
}

export async function resizeImage(
  images: ImagesService,
  original: ArrayBuffer,
  maxDimension: number,
  quality = 90
): Promise<ArrayBuffer> {
  return await images.transform(
    original,
    {
      width: maxDimension,
      height: maxDimension,
      fit: "cover",
      gravity: "face",
    },
    { format: "image/webp", quality }
  )
}

export async function generateImageHash(
  buffer: ArrayBuffer,
  length: number
): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer)
  const hashArray = new Uint8Array(hashBuffer)
  const hashHex = Array.from(hashArray)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")

  return hashHex.slice(0, length)
}
