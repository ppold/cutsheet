import { ImageValidationErrorSchema } from "@cutsheet/core/shared/image.schema"
import { z } from "zod"
import { AVATAR_CONFIG, AVATAR_VARIANTS } from "./avatar.config"

export const AvatarUploadResponseSchema = z.object({
  avatarHash: z.string().length(AVATAR_CONFIG.hashLength),
  avatarPlaceholder: z.string(),
  avatarUrl: z.string().startsWith("/api/avatar/"),
})
export type AvatarUploadResponse = z.infer<typeof AvatarUploadResponseSchema>

export const AvatarInfoSchema = z.object({
  hasCustomAvatar: z.boolean(),
  avatarHash: z.string().nullable(),
  avatarPlaceholder: z.string().nullable(),
  oauthImage: z.string().url().nullable(),
})
export type AvatarInfo = z.infer<typeof AvatarInfoSchema>

export const AvatarVariantSchema = z.enum(
  AVATAR_VARIANTS as [string, ...string[]]
)

export const AvatarValidationErrorSchema = ImageValidationErrorSchema
export type AvatarValidationError = z.infer<typeof AvatarValidationErrorSchema>

export const AvatarServeInputSchema = z.object({
  userId: z.string(),
  hash: z.string(),
  variant: AvatarVariantSchema,
})
export type AvatarServeInput = z.infer<typeof AvatarServeInputSchema>
