import type { LucideIcon } from "lucide-react"
import { cn } from "#lib/utils"

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  variant?: "muted" | "primary"
  size?: "sm" | "md" | "lg"
  className?: string
  children?: React.ReactNode
}

const sizeConfig = {
  sm: {
    container: "py-8 gap-3",
    iconContainer: "size-12 rounded-xl",
    icon: "size-6",
    title: "text-sm",
    description: "text-xs",
  },
  md: {
    container: "py-12 gap-3",
    iconContainer: "size-12 rounded-xl",
    icon: "size-6",
    title: "text-sm",
    description: "text-xs",
  },
  lg: {
    container: "h-[60vh] gap-4",
    iconContainer: "size-16 rounded-2xl",
    icon: "size-8",
    title: "text-base",
    description: "text-sm max-w-sm",
  },
}

const variantConfig = {
  muted: {
    iconContainer: "bg-muted/50",
    icon: "text-muted-foreground/70",
  },
  primary: {
    iconContainer: "bg-primary/10",
    icon: "text-primary",
  },
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  variant = "muted",
  size = "md",
  className,
  children,
}: EmptyStateProps) {
  const sizeStyles = sizeConfig[size]
  const variantStyles = variantConfig[variant]

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-4 text-center",
        sizeStyles.container,
        className
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center",
          sizeStyles.iconContainer,
          variantStyles.iconContainer
        )}
      >
        <Icon
          aria-hidden="true"
          className={cn(sizeStyles.icon, variantStyles.icon)}
        />
      </div>
      <div className="space-y-1">
        <p className={cn("font-medium text-foreground", sizeStyles.title)}>
          {title}
        </p>
        {description && (
          <p className={cn("text-muted-foreground", sizeStyles.description)}>
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  )
}
