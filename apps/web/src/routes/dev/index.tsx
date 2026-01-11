import { createFileRoute, Link } from "@tanstack/react-router"

export const Route = createFileRoute("/dev/")({
  beforeLoad: () => {
    // Block access in production
    if (import.meta.env.PROD) {
      throw new Error("Dev routes are not available in production")
    }
  },
  component: DevIndexPage,
})

function DevIndexPage() {
  return (
    <div className="container mx-auto max-w-4xl space-y-8 p-8">
      <div className="space-y-2">
        <h1 className="font-bold text-4xl tracking-tight">Developer Tools</h1>
        <p className="text-lg text-muted-foreground">
          Utilities and reference pages for development.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-semibold text-2xl">Design System</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            className="group block rounded-lg border bg-card p-6 transition-colors hover:bg-accent"
            to="/dev/colors"
          >
            <h3 className="mb-2 font-semibold text-lg group-hover:text-accent-foreground">
              Color System
            </h3>
            <p className="text-muted-foreground text-sm">
              Visual reference for all semantic color tokens, contrast ratios,
              and usage examples. Includes light/dark mode comparison.
            </p>
          </Link>
        </div>
      </section>

      <section className="rounded-lg border bg-muted/50 p-6">
        <h2 className="mb-4 font-semibold text-xl">Documentation</h2>
        <p className="mb-4 text-muted-foreground text-sm">
          View documentation in your repository:
        </p>
        <ul className="space-y-2 text-sm">
          <li>
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              docs/design-system/color-tokens.md
            </code>
            {" - "}
            <span className="text-muted-foreground">
              Color tokens, WCAG compliance, testing guide
            </span>
          </li>
          <li>
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              CONVENTIONS.md
            </code>
            {" - "}
            <span className="text-muted-foreground">
              File naming and coding patterns
            </span>
          </li>
        </ul>
      </section>

      <div className="border-t pt-6 text-muted-foreground text-sm">
        <p>
          These pages are for development only. Access them at{" "}
          <code className="rounded bg-muted px-1 py-0.5">/dev/*</code>
        </p>
      </div>
    </div>
  )
}
