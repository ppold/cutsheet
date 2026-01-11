import type { ReactNode } from "react"
import { cn } from "#lib/utils"

interface KbdProps {
  children: ReactNode
  className?: string
}

export function Kbd({ children, className }: KbdProps) {
  return (
    <kbd
      className={cn(
        "inline-flex min-w-7 items-center justify-center rounded-md border border-border/80 bg-muted/60 px-2 py-1 font-medium font-mono text-foreground text-xs shadow-kbd",
        className
      )}
    >
      {children}
    </kbd>
  )
}
