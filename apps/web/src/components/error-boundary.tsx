// biome-ignore-all lint: ErrorBoundary requires class component - no hooks API exists for getDerivedStateFromError
import { AlertTriangle } from "lucide-react"
import { Component, type ReactNode } from "react"
import { Button } from "#components/ui/button"

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-6 p-4">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-destructive-muted">
            <AlertTriangle
              aria-hidden="true"
              className="size-8 text-destructive-muted-foreground"
            />
          </div>
          <div className="space-y-2 text-center">
            <h2 className="font-semibold text-xl">Something went wrong</h2>
            <p className="max-w-sm text-muted-foreground text-sm">
              An unexpected error occurred. Try refreshing the page.
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              aria-label="Try again to recover from error"
              onClick={this.handleReset}
              variant="outline"
            >
              Try again
            </Button>
            <Button
              aria-label="Refresh page to reload application"
              onClick={() => window.location.reload()}
            >
              Refresh page
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
