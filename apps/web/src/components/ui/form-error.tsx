import { cn } from "#lib/utils"

interface FormErrorProps {
  message: string | null | undefined
  className?: string
}

export function FormError({ message, className }: FormErrorProps) {
  if (!message) {
    return null
  }

  return (
    <div
      aria-live="polite"
      className={cn(
        "fade-in-0 slide-in-from-top-1 animate-in rounded-md bg-destructive-muted px-3 py-2 text-destructive-muted-foreground text-sm duration-fast",
        className
      )}
      role="alert"
    >
      {message}
    </div>
  )
}
