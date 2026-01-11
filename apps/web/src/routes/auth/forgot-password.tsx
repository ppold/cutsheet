import { Turnstile } from "@marsidev/react-turnstile"
import { useForm, useStore } from "@tanstack/react-form"
import { createFileRoute } from "@tanstack/react-router"
import { ArrowLeft, Mail } from "lucide-react"
import { useState } from "react"
import { TURNSTILE_SITE_KEY, useTurnstile } from "#components/auth/turnstile"
import { Button } from "#components/ui/button"
import { FormError } from "#components/ui/form-error"
import { LoadingButton } from "#components/ui/loading-button"
import { LoadingLink } from "#components/ui/loading-link"
import { authClient } from "#lib/auth-client"
import { FormField, fieldValidators } from "#lib/form"

export const Route = createFileRoute("/auth/forgot-password")({
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const turnstile = useTurnstile()

  const form = useForm({
    defaultValues: {
      email: "",
    },
    onSubmit: async ({ value }) => {
      setError(null)
      const result = await authClient.requestPasswordReset({
        email: value.email,
        redirectTo: "/auth/reset-password",
        fetchOptions: {
          headers: turnstile.headers,
        },
      })
      if (result.error) {
        setError(result.error.message ?? "Failed to send reset email")
        turnstile.reset()
      } else {
        setSent(true)
      }
    },
  })

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)

  if (sent) {
    return (
      <div className="mx-auto w-full max-w-sm">
        <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
          <div className="mb-6 space-y-3 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10">
              <Mail className="size-7 text-primary" />
            </div>
            <h1 className="font-semibold text-2xl tracking-tight">
              Check your email
            </h1>
            <p className="text-muted-foreground text-sm">
              We've sent a password reset link to your email address. Click the
              link to reset your password.
            </p>
          </div>
          <div className="space-y-3">
            <Button
              className="w-full"
              onClick={() => setSent(false)}
              variant="outline"
            >
              Try another email
            </Button>
            <Button asChild className="w-full" variant="ghost">
              <LoadingLink to="/auth/sign-in">
                <ArrowLeft className="mr-2 size-4" />
                Back to sign in
              </LoadingLink>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
        <div className="mb-6 space-y-2 text-center">
          <h1 className="font-semibold text-2xl tracking-tight">
            Forgot password?
          </h1>
          <p className="text-muted-foreground text-sm">
            Enter your email and we'll send you a reset link
          </p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            if (!turnstile.isReady) {
              return
            }
            form.handleSubmit()
          }}
        >
          <form.Field name="email" validators={fieldValidators.email}>
            {(field) => (
              <FormField
                autoFocus
                field={field}
                label="Email"
                placeholder="you@example.com"
                type="email"
              />
            )}
          </form.Field>

          <FormError message={error} />

          {TURNSTILE_SITE_KEY && (
            <Turnstile
              onExpire={() => turnstile.reset()}
              onSuccess={turnstile.setToken}
              options={{ theme: "auto", size: "flexible" }}
              siteKey={TURNSTILE_SITE_KEY}
            />
          )}

          <LoadingButton
            className="w-full"
            disabled={!turnstile.isReady}
            isLoading={isSubmitting}
            loadingText="Sending..."
            minDisplayMs={400}
            type="submit"
          >
            Send reset link
          </LoadingButton>
        </form>

        <p className="mt-6 text-center text-muted-foreground text-sm">
          Remember your password?{" "}
          <LoadingLink
            className="font-medium text-primary transition-colors hover:text-primary/80"
            to="/auth/sign-in"
          >
            Sign in
          </LoadingLink>
        </p>
      </div>
    </div>
  )
}
