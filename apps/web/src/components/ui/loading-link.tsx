import { Link, useRouterState } from "@tanstack/react-router"
import { type ReactNode, useState } from "react"
import { Spinner } from "#components/ui/spinner"
import { cn } from "#lib/utils"

interface LoadingLinkProps {
  to: string
  children: ReactNode
  className?: string
  tabIndex?: number
  search?: Record<string, unknown>
}

export function LoadingLink({
  to,
  children,
  className,
  tabIndex,
  search,
}: LoadingLinkProps) {
  const [clicked, setClicked] = useState(false)
  const currentPath = useRouterState({ select: (s) => s.location.pathname })

  const isNavigating = clicked && currentPath !== to

  return (
    <Link
      className={cn(
        "inline-flex items-center gap-1.5",
        isNavigating && "pointer-events-none opacity-70",
        className
      )}
      onClick={() => setClicked(true)}
      search={search}
      tabIndex={tabIndex}
      to={to}
    >
      {isNavigating && <Spinner className="size-3" />}
      {children}
    </Link>
  )
}
