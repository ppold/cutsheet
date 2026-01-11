// biome-ignore-all lint/suspicious/noEmptyBlockStatements: SSR stub for sonner - all methods are intentional no-ops since toasts are client-only
export const toast = () => {}
toast.success = () => {}
toast.error = () => {}
toast.info = () => {}
toast.warning = () => {}
toast.loading = () => {}
toast.promise = () => {}
toast.dismiss = () => {}
toast.custom = () => {}

// Must match client-side Toaster structure to avoid hydration mismatch
export function Toaster() {
  return (
    <section
      aria-atomic="false"
      aria-label="Notifications alt+T"
      aria-live="polite"
      aria-relevant="additions text"
      suppressHydrationWarning={true}
      tabIndex={-1}
    />
  )
}
