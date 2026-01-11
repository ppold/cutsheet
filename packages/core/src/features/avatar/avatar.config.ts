import type { ImageConstraints } from "@cutsheet/core/shared/image.schema"
import { IMAGE_DEFAULTS } from "@cutsheet/core/shared/image.schema"

export const AVATAR_CONFIG = {
  upload: {
    maxFileSize: 5 * 1024 * 1024, // 5MB
    maxDimensions: 2048,
    minDimensions: 200,
    acceptedMimeTypes: IMAGE_DEFAULTS.acceptedMimeTypes,
    allowAnimated: false,
  } satisfies ImageConstraints,
  variants: {
    "avatar-64": { size: 64, quality: 78, isLqip: false },
    "avatar-128": { size: 128, quality: 80, isLqip: false },
    "avatar-256": { size: 256, quality: 82, isLqip: false },
    "avatar-512": { size: 512, quality: 85, isLqip: false },
    "avatar-64-lqip": { size: 64, quality: 20, isLqip: true },
    "avatar-128-lqip": { size: 128, quality: 20, isLqip: true },
    "avatar-256-lqip": { size: 256, quality: 20, isLqip: true },
    "avatar-512-lqip": { size: 512, quality: 20, isLqip: true },
  },
  inlineLqip: {
    size: 20,
    quality: 30,
  },
  hashLength: 8,
} as const

export type AvatarVariant = keyof typeof AVATAR_CONFIG.variants
export const AVATAR_VARIANTS = Object.keys(
  AVATAR_CONFIG.variants
) as AvatarVariant[]
