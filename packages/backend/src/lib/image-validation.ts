import type {
  ImageConstraints,
  ImageValidationError,
} from "@cutsheet/core/shared/image.schema"
import { imageSize } from "image-size"

export type ValidationResult =
  | { valid: true }
  | { valid: false; error: ImageValidationError }

const MAGIC_BYTES: Record<string, number[]> = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "image/gif": [0x47, 0x49, 0x46],
  "image/webp": [0x52, 0x49, 0x46, 0x46],
}

const ISOBMFF_TYPES = new Set(["image/heic", "image/heif", "image/avif"])

export function validateMagicBytes(
  buffer: ArrayBuffer,
  mimeType: string
): boolean {
  const bytes = new Uint8Array(buffer)

  const expected = MAGIC_BYTES[mimeType]
  if (expected) {
    return expected.every((byte, i) => bytes[i] === byte)
  }

  if (ISOBMFF_TYPES.has(mimeType)) {
    if (bytes.length < 12) {
      return false
    }
    const ftyp = String.fromCharCode(
      bytes[4] ?? 0,
      bytes[5] ?? 0,
      bytes[6] ?? 0,
      bytes[7] ?? 0
    )
    return ftyp === "ftyp"
  }

  return true
}

export function validateImageDimensions(
  width: number,
  height: number,
  constraints: ImageConstraints
): ValidationResult {
  const { minDimensions, maxDimensions } = constraints

  if (minDimensions && (width < minDimensions || height < minDimensions)) {
    return {
      valid: false,
      error: {
        code: "INVALID_DIMENSIONS",
        message: `Image too small. Minimum: ${minDimensions}x${minDimensions}px`,
      },
    }
  }

  if (maxDimensions && (width > maxDimensions || height > maxDimensions)) {
    return {
      valid: false,
      error: {
        code: "INVALID_DIMENSIONS",
        message: `Image too large. Maximum: ${maxDimensions}x${maxDimensions}px`,
      },
    }
  }

  return { valid: true }
}

export function validateImageFile(
  file: ArrayBuffer,
  mimeType: string,
  constraints: ImageConstraints
): ValidationResult {
  const { acceptedMimeTypes, maxFileSize } = constraints

  if (!acceptedMimeTypes.includes(mimeType)) {
    return {
      valid: false,
      error: {
        code: "INVALID_TYPE",
        message: `Invalid file type. Accepted: ${acceptedMimeTypes.join(", ")}`,
      },
    }
  }

  if (file.byteLength > maxFileSize) {
    return {
      valid: false,
      error: {
        code: "FILE_TOO_LARGE",
        message: `File too large. Maximum size: ${maxFileSize / 1024 / 1024}MB`,
      },
    }
  }

  if (!validateMagicBytes(file, mimeType)) {
    return {
      valid: false,
      error: {
        code: "INVALID_TYPE",
        message: "File content does not match declared type",
      },
    }
  }

  return { valid: true }
}

export interface ImageDimensions {
  width: number
  height: number
}

export function getImageDimensions(
  buffer: ArrayBuffer
): ImageDimensions | null {
  try {
    const result = imageSize(new Uint8Array(buffer))
    if (result.width && result.height) {
      return { width: result.width, height: result.height }
    }
    return null
  } catch {
    return null
  }
}

export function isAnimatedGif(buffer: ArrayBuffer): boolean {
  const arr = new Uint8Array(buffer)

  const header = String.fromCharCode(...arr.slice(0, 6))
  if (header !== "GIF87a" && header !== "GIF89a") {
    return false
  }

  let imageCount = 0
  for (let i = 0; i < arr.length - 1; i++) {
    if (arr[i] === 0x2c) {
      imageCount++
      if (imageCount > 1) {
        return true
      }
    }
  }

  return false
}
