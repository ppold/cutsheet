import { cn } from "#lib/utils"

function Skeleton({
  className,
  shimmer = false,
  ...props
}: React.ComponentProps<"div"> & { shimmer?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-md bg-muted",
        shimmer ? "animate-shimmer" : "animate-pulse",
        className
      )}
      data-slot="skeleton"
      role="presentation"
      {...props}
    />
  )
}

function SkeletonText({
  lines = 1,
  className,
}: {
  lines?: number
  className?: string
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }, (_, i) => `line-${i}`).map((id, i) => (
        <Skeleton
          className={cn("h-4", i === lines - 1 && lines > 1 && "w-3/4")}
          key={id}
        />
      ))}
    </div>
  )
}

function SkeletonAvatar({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const sizeClasses = {
    sm: "size-8",
    md: "size-10",
    lg: "size-14",
  }
  return (
    <Skeleton className={cn("rounded-full", sizeClasses[size], className)} />
  )
}

function SkeletonButton({
  size = "default",
  className,
}: {
  size?: "sm" | "default" | "lg"
  className?: string
}) {
  const sizeClasses = {
    sm: "h-8 w-20",
    default: "h-10 w-24",
    lg: "h-12 w-32",
  }
  return <Skeleton className={cn(sizeClasses[size], className)} />
}

function SkeletonInput({ className }: { className?: string }) {
  return <Skeleton className={cn("h-10 w-full", className)} />
}

function SkeletonCard({
  className,
  children,
}: {
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div className={cn("space-y-3 rounded-lg border p-4", className)}>
      {children ?? (
        <>
          <Skeleton className="h-5 w-1/3" />
          <SkeletonText lines={2} />
        </>
      )}
    </div>
  )
}

function SkeletonMessage({
  isUser = false,
  className,
}: {
  isUser?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex w-full gap-3 px-2 py-2 md:px-4 md:py-3",
        isUser ? "justify-end" : "justify-start",
        className
      )}
    >
      <div
        className={cn(
          "flex max-w-[90%] flex-col gap-1.5 md:max-w-[75%]",
          isUser && "items-end"
        )}
      >
        <Skeleton
          className={cn(
            "rounded-2xl px-4 py-3",
            isUser
              ? "h-12 w-48 bg-primary/20"
              : "h-16 w-64 border-primary/15 border-l-2 bg-muted/50"
          )}
        />
      </div>
    </div>
  )
}

function SkeletonList({
  count = 3,
  className,
  itemClassName,
}: {
  count?: number
  className?: string
  itemClassName?: string
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: count }, (_, i) => `item-${i}`).map((id) => (
        <Skeleton className={cn("h-10", itemClassName)} key={id} />
      ))}
    </div>
  )
}

export {
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonCard,
  SkeletonInput,
  SkeletonList,
  SkeletonMessage,
  SkeletonText,
}
