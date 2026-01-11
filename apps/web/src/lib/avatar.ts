export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl"

const SIZE_TO_VARIANT: Record<AvatarSize, string> = {
  xs: "avatar-64",
  sm: "avatar-64",
  md: "avatar-128",
  lg: "avatar-256",
  xl: "avatar-512",
}

const SIZE_TO_CSS: Record<AvatarSize, string> = {
  xs: "size-6",
  sm: "size-8",
  md: "size-12",
  lg: "size-24",
  xl: "size-48",
}

export interface AvatarUrlOptions {
  userId: string
  avatarHash: string | null
  avatarOrigin: string | null
  oauthImage: string | null
  size: AvatarSize
}

export function getAvatarUrl(options: AvatarUrlOptions): string | null {
  const { userId, avatarHash, avatarOrigin, oauthImage, size } = options

  if (avatarHash) {
    const variant = SIZE_TO_VARIANT[size]
    const path = `/api/avatar/${userId}/${avatarHash}/${variant}`

    if (typeof window !== "undefined" && avatarOrigin) {
      const currentHost = window.location.host
      if (currentHost !== avatarOrigin) {
        return `https://${avatarOrigin}${path}`
      }
    }

    return path
  }

  if (oauthImage) {
    return oauthImage
  }

  return null
}

export function getAvatarSizeClass(size: AvatarSize): string {
  return SIZE_TO_CSS[size]
}

/**
 * Wrap a base64 placeholder image in an SVG with Gaussian blur.
 * The blur is applied at render time by the browser GPU, hiding
 * upscaling artifacts when the tiny placeholder is stretched.
 */
export function createBlurredPlaceholder(base64DataUrl: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" preserveAspectRatio="xMidYMid slice">
  <filter id="b" color-interpolation-filters="sRGB">
    <feGaussianBlur stdDeviation="0.05"/>
    <feComponentTransfer>
      <feFuncA type="discrete" tableValues="1 1"/>
    </feComponentTransfer>
  </filter>
  <image filter="url(#b)" href="${base64DataUrl}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"/>
</svg>`

  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
