import type { PropsWithChildren } from "react"
import { cn } from "#lib/utils"

interface ChatInputWrapperProps {
  className?: string
}

export function ChatInputWrapper({
  children,
  className,
}: PropsWithChildren<ChatInputWrapperProps>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-input bg-background p-3 shadow-sm",
        "focus-within:border-ring focus-within:outline-none focus-within:ring-[length:var(--ring-width)] focus-within:ring-ring/50",
        "[&_[data-slot=input-group]]:!border-0 [&_[data-slot=input-group]]:!ring-0",
        "[&_[data-slot=input-group]]:bg-transparent [&_[data-slot=input-group]]:p-0 [&_[data-slot=input-group]]:shadow-none",
        "dark:[&_[data-slot=input-group]]:bg-transparent",
        className
      )}
    >
      {children}
    </div>
  )
}
