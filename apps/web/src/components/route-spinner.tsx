import { Loader2 } from "lucide-react"

export function RouteSpinner() {
  return (
    <div className="flex h-full min-h-32 items-center justify-center">
      <Loader2
        aria-label="Loading"
        className="size-6 animate-spin text-muted-foreground"
      />
    </div>
  )
}
