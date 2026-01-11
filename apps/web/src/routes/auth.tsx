import { createFileRoute, Outlet } from "@tanstack/react-router"

export const Route = createFileRoute("/auth")({
  component: AuthLayout,
})

function AuthLayout() {
  return (
    <div className="grain-texture relative flex min-h-[calc(100dvh-var(--header-height))] items-center justify-center p-4 outline-none">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-muted/30 via-transparent to-transparent" />
      <div className="relative z-10 w-full">
        <section aria-label="Authentication">
          <Outlet />
        </section>
      </div>
    </div>
  )
}
