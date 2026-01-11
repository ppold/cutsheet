import {
  AVATAR_CONFIG,
  type AvatarVariant,
} from "@cutsheet/core/features/avatar/avatar.config"
import { avatarContract } from "@cutsheet/core/features/avatar/avatar.contract"
import type { UserId } from "@cutsheet/core/features/user/user.schema"
import { CloudflareRatelimiter } from "@orpc/experimental-ratelimit/cloudflare-ratelimit"
import { implement } from "@orpc/server"
import { requireAuth } from "#lib/auth-middleware"
import type { BaseContext } from "#lib/context"
import {
  deleteImagesByPrefix,
  deleteImageVariants,
  getImage,
  getOriginalKey,
  getVariantKey,
  storeImage,
} from "#lib/image-storage"
import {
  generateImageHash,
  generateLqip,
  resizeImage,
  transformImage,
} from "#lib/image-transform"
import {
  getImageDimensions,
  isAnimatedGif,
  validateImageDimensions,
  validateImageFile,
} from "#lib/image-validation"
import { createImagesService, createMockImagesService } from "#lib/images"
import { getLogger } from "#lib/logger"
import {
  clearAvatarData,
  getAvatarData,
  updateAvatarData,
} from "./avatar-db.service"

const log = getLogger(["avatar", "router"])

const os = implement(avatarContract).$context<BaseContext>()

const authMiddleware = os.middleware(async ({ context, next }) =>
  next({ context: await requireAuth(context) })
)

const authenticated = os.use(authMiddleware)

const get = authenticated.get.handler(async ({ context }) => {
  const data = await getAvatarData(context.db, context.userId)

  return {
    hasCustomAvatar: Boolean(data?.avatarHash),
    avatarHash: data?.avatarHash ?? null,
    avatarPlaceholder: data?.avatarPlaceholder ?? null,
    oauthImage: data?.image ?? null,
  }
})

const upload = authenticated.upload.handler(
  async ({ context, input, errors }) => {
    if (context.env.RATE_LIMIT_AVATAR) {
      const limiter = new CloudflareRatelimiter(context.env.RATE_LIMIT_AVATAR)
      const result = await limiter.limit(context.userId)
      if (!result.success) {
        throw errors.RATE_LIMITED({
          data: {
            retryAfter: Math.ceil(
              ((result.reset ?? Date.now() + 60_000) - Date.now()) / 1000
            ),
          },
        })
      }
    }

    const file = input.file
    const buffer = await file.arrayBuffer()
    const mimeType = file.type

    const fileValidation = validateImageFile(
      buffer,
      mimeType,
      AVATAR_CONFIG.upload
    )
    if (!fileValidation.valid) {
      throw errors.VALIDATION_ERROR({ data: fileValidation.error })
    }

    if (mimeType === "image/gif" && isAnimatedGif(buffer)) {
      throw errors.VALIDATION_ERROR({
        data: {
          code: "ANIMATED_NOT_ALLOWED",
          message: "Animated images are not supported",
        },
      })
    }

    const dimensions = getImageDimensions(buffer)
    if (dimensions) {
      const dimensionValidation = validateImageDimensions(
        dimensions.width,
        dimensions.height,
        AVATAR_CONFIG.upload
      )
      if (!dimensionValidation.valid) {
        throw errors.VALIDATION_ERROR({ data: dimensionValidation.error })
      }
    }

    const images = context.env.USE_MOCK_IMAGES
      ? createMockImagesService()
      : createImagesService(context.env)
    const processed = await resizeImage(
      images,
      buffer,
      AVATAR_CONFIG.upload.maxDimensions
    )

    const [avatarHash, avatarPlaceholder] = await Promise.all([
      generateImageHash(processed, AVATAR_CONFIG.hashLength),
      generateLqip(
        images,
        processed,
        AVATAR_CONFIG.inlineLqip.size,
        AVATAR_CONFIG.inlineLqip.quality
      ),
    ])

    const avatarPrefix = `avatars/${context.userId}/`
    await deleteImageVariants(context.env, avatarPrefix)
    await storeImage(
      context.env,
      getOriginalKey("avatars", context.userId),
      processed,
      "image/webp"
    )
    const avatarOrigin = new URL(context.env.BETTER_AUTH_URL).host
    await updateAvatarData(context.db, context.userId, {
      avatarHash,
      avatarPlaceholder,
      avatarOrigin,
    })

    log.info("Avatar uploaded: {userId} {hash}", {
      userId: context.userId,
      hash: avatarHash,
    })

    return {
      avatarHash,
      avatarPlaceholder,
      avatarUrl: `/api/avatar/${context.userId}/${avatarHash}/avatar-128`,
    }
  }
)

const remove = authenticated.remove.handler(async ({ context }) => {
  const avatarPrefix = `avatars/${context.userId}/`
  await deleteImagesByPrefix(context.env, avatarPrefix)
  await clearAvatarData(context.db, context.userId)
  log.info("Avatar removed: {userId}", { userId: context.userId })
})

const serve = os.serve.handler(async ({ context, input, errors }) => {
  const { userId, variant } = input

  const acceptsAvif = context.headers.get("Accept")?.includes("image/avif")
  const format = acceptsAvif ? "avif" : "webp"

  const variantKey = getVariantKey(
    "avatars",
    userId,
    variant as AvatarVariant,
    format
  )
  let imageData = await getImage(context.env, variantKey)

  if (!imageData) {
    const originalKey = getOriginalKey("avatars", userId)
    const original = await getImage(context.env, originalKey)
    if (!original) {
      context.waitUntil(
        clearAvatarData(context.db, userId as UserId).then(() => {
          log.info("Cleared stale avatar data for user {userId}", { userId })
        })
      )
      throw errors.NOT_FOUND({ data: { message: "Avatar not found" } })
    }

    const images = context.env.USE_MOCK_IMAGES
      ? createMockImagesService()
      : createImagesService(context.env)
    const variantConfig = AVATAR_CONFIG.variants[variant as AvatarVariant]
    imageData = await transformImage(
      images,
      original,
      variantConfig,
      `image/${format}`
    )

    context.waitUntil(
      storeImage(context.env, variantKey, imageData, `image/${format}`)
    )
  }

  context.resHeaders?.set(
    "Cache-Control",
    "public, max-age=31536000, immutable"
  )
  context.resHeaders?.set("Vary", "Accept")

  context.resHeaders?.set("Content-Security-Policy", "default-src 'none'")
  context.resHeaders?.set("X-Content-Type-Options", "nosniff")

  return new Blob([imageData], { type: `image/${format}` })
})

export const avatarRouter = os.router({
  get,
  upload,
  remove,
  serve,
})
