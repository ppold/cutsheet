import { Avatar, AvatarFallback, AvatarImage } from "#components/ui/avatar"
import {
  type AvatarSize,
  createBlurredPlaceholder,
  getAvatarSizeClass,
  getAvatarUrl,
} from "#lib/avatar"
import { cn } from "#lib/utils"

export interface UserAvatarProps {
  userId: string
  avatarHash?: string | null
  avatarPlaceholder?: string | null
  avatarOrigin?: string | null
  oauthImage?: string | null
  name?: string | null
  size?: AvatarSize
  className?: string
}

export function UserAvatar({
  userId,
  avatarHash = null,
  avatarPlaceholder = null,
  avatarOrigin = null,
  oauthImage = null,
  name = null,
  size = "md",
  className,
}: UserAvatarProps) {
  const sizeClass = getAvatarSizeClass(size)
  const avatarUrl = getAvatarUrl({
    userId,
    avatarHash,
    avatarOrigin,
    oauthImage,
    size,
  })

  const initials =
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "?"

  const getBackgroundStyle = (): React.CSSProperties | undefined => {
    if (!(avatarHash && avatarPlaceholder)) {
      return undefined
    }

    return {
      backgroundImage: `url("${createBlurredPlaceholder(avatarPlaceholder)}")`,
      backgroundSize: "cover",
    }
  }

  return (
    <Avatar className={cn(sizeClass, className)}>
      <AvatarImage
        alt={name ?? "User avatar"}
        src={avatarUrl ?? undefined}
        style={getBackgroundStyle()}
      />
      <AvatarFallback className="font-medium text-xs">
        {avatarPlaceholder ? (
          <img
            alt=""
            aria-hidden="true"
            className="size-full object-cover"
            height={32}
            src={createBlurredPlaceholder(avatarPlaceholder)}
            width={32}
          />
        ) : (
          initials
        )}
      </AvatarFallback>
    </Avatar>
  )
}
