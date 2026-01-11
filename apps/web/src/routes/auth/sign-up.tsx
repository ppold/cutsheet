import { Turnstile } from "@marsidev/react-turnstile"
import { useForm, useStore } from "@tanstack/react-form"
import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { zodValidator } from "@tanstack/zod-adapter"
import { type ChangeEvent, useMemo, useState } from "react"
import { z } from "zod"
import { TURNSTILE_SITE_KEY, useTurnstile } from "#components/auth/turnstile"
import { FormError } from "#components/ui/form-error"
import { Label } from "#components/ui/label"
import { LoadingButton } from "#components/ui/loading-button"
import { LoadingLink } from "#components/ui/loading-link"
import { PasswordInput } from "#components/ui/password-input"
import { usePasswordStrength } from "#hooks/use-password-strength"
import {
  SESSION_QUERY_KEY,
  sessionQueryOptions,
  signUp,
} from "#lib/auth-client"
import { FormField, fieldValidators } from "#lib/form"
import {
  MIN_PASSWORD_LENGTH,
  WEAK_PASSWORD_THRESHOLD,
} from "#lib/password-strength"
import { cn } from "#lib/utils"

const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute("/auth/sign-up")({
  validateSearch: zodValidator(searchSchema),
  component: SignUpPage,
})

function SignUpPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { redirect: redirectTo } = Route.useSearch()
  const [error, setError] = useState<string | null>(null)
  const [isNavigating, setIsNavigating] = useState(false)
  const turnstile = useTurnstile()

  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        const result = await signUp.email({
          name: value.name,
          email: value.email,
          password: value.password,
          callbackURL: "/auth/verify-email",
          fetchOptions: {
            headers: turnstile.headers,
          },
        })
        if (result.error) {
          setError(result.error.message ?? "Sign up failed")
          turnstile.reset()
        } else if (result.data?.token) {
          setIsNavigating(true)
          await queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
          await queryClient.fetchQuery(sessionQueryOptions)
          navigate({ to: redirectTo ?? "/chat/new" })
        } else {
          setIsNavigating(true)
          navigate({ to: "/auth/check-email", search: { email: value.email } })
        }
      } catch {
        setError("An unexpected error occurred")
        setIsNavigating(false)
        turnstile.reset()
      }
    },
  })

  // Penalize passwords containing user's name or email
  const userInputs = useMemo(
    () => [form.state.values.name, form.state.values.email].filter(Boolean),
    [form.state.values.name, form.state.values.email]
  )

  const {
    result: strengthResult,
    updatePassword,
    preload,
  } = usePasswordStrength(userInputs)

  const password = form.state.values.password
  const passwordScore = strengthResult?.score ?? null
  const isPasswordWeak =
    passwordScore !== null && passwordScore < WEAK_PASSWORD_THRESHOLD
  const isPasswordLongEnough = password.length >= MIN_PASSWORD_LENGTH

  const feedback = useMemo(() => {
    if (!strengthResult) {
      return undefined
    }
    return {
      warning: strengthResult.feedback.warning || undefined,
      suggestions: strengthResult.feedback.suggestions,
    }
  }, [strengthResult])

  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    form.setFieldValue("password", value)
    updatePassword(value)
  }

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const isLoading = isSubmitting || isNavigating

  const canSubmit =
    turnstile.isReady &&
    isPasswordLongEnough &&
    form.state.values.name.length > 0 &&
    form.state.values.email.length > 0

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
        <div className="mb-6 space-y-2 text-center">
          <h1 className="font-semibold text-2xl tracking-tight">
            Create an account
          </h1>
          <p className="text-muted-foreground text-sm">
            Get started with your free account
          </p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            if (!canSubmit) {
              return
            }
            form.handleSubmit()
          }}
        >
          <form.Field name="name" validators={fieldValidators.name}>
            {(field) => (
              <FormField
                autoFocus
                field={field}
                label="Name"
                placeholder="John Doe"
                type="text"
              />
            )}
          </form.Field>

          <form.Field name="email" validators={fieldValidators.email}>
            {(field) => (
              <FormField
                field={field}
                label="Email"
                placeholder="you@example.com"
                type="email"
              />
            )}
          </form.Field>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
            </div>
            <PasswordInput
              autoComplete="new-password"
              feedback={feedback}
              id="password"
              name="password"
              onChange={handlePasswordChange}
              onFocus={preload}
              placeholder="••••••••"
              score={passwordScore}
              showStrengthMeter={password.length > 0}
              value={password}
            />
            <div
              aria-live="polite"
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-200",
                password.length > 0 && !isPasswordLongEnough
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              )}
            >
              <p className="overflow-hidden text-destructive text-xs">
                Password must be at least 8 characters
              </p>
            </div>
            <div
              aria-live="polite"
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-200",
                isPasswordLongEnough && isPasswordWeak
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              )}
            >
              <p className="overflow-hidden text-amber-600 text-xs">
                Consider choosing a stronger password
              </p>
            </div>
          </div>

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
            disabled={!canSubmit}
            isLoading={isLoading}
            loadingText="Creating account..."
            minDisplayMs={400}
            type="submit"
          >
            Create account
          </LoadingButton>
        </form>

        <p className="mt-6 text-center text-muted-foreground text-sm">
          Already have an account?{" "}
          <LoadingLink
            className="font-medium text-primary transition-colors hover:text-primary/80"
            search={{ redirect: redirectTo }}
            to="/auth/sign-in"
          >
            Sign in
          </LoadingLink>
        </p>
      </div>
    </div>
  )
}
