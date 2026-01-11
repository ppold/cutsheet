import { z } from "zod"

export const IMAGE_DEFAULTS = {
  maxFileSize: 10 * 1024 * 1024, // 10MB
  acceptedMimeTypes: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/heic",
    "image/heif",
    "image/avif",
  ] as const,
} as const

export type ImageMimeType = (typeof IMAGE_DEFAULTS.acceptedMimeTypes)[number]

export interface ImageConstraints {
  maxFileSize: number
  minDimensions?: number
  maxDimensions?: number
  acceptedMimeTypes: readonly string[]
  allowAnimated?: boolean
}

export const ImageValidationErrorCodeSchema = z.enum([
  "FILE_TOO_LARGE",
  "FILE_TOO_SMALL",
  "INVALID_TYPE",
  "INVALID_DIMENSIONS",
  "ANIMATED_NOT_ALLOWED",
])
export type ImageValidationErrorCode = z.infer<
  typeof ImageValidationErrorCodeSchema
>

export const ImageValidationErrorSchema = z.object({
  code: ImageValidationErrorCodeSchema,
  message: z.string(),
})
export type ImageValidationError = z.infer<typeof ImageValidationErrorSchema>
