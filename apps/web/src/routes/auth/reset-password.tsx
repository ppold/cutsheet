import { useForm, useStore } from "@tanstack/react-form"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { zodValidator } from "@tanstack/zod-adapter"
import { CheckCircle } from "lucide-react"
import { type ChangeEvent, useEffect, useMemo, useState } from "react"
import { z } from "zod"
import { Button } from "#components/ui/button"
import { FormError } from "#components/ui/form-error"
import { Label } from "#components/ui/label"
import { LoadingButton } from "#components/ui/loading-button"
import { LoadingLink } from "#components/ui/loading-link"
import { PasswordInput } from "#components/ui/password-input"
import { usePasswordStrength } from "#hooks/use-password-strength"
import { resetPassword } from "#lib/auth-client"
import {
  MIN_PASSWORD_LENGTH,
  WEAK_PASSWORD_THRESHOLD,
} from "#lib/password-strength"
import { cn } from "#lib/utils"

const REDIRECT_DELAY_SECONDS = 4

const searchSchema = z.object({
  token: z.string().optional(),
})

export const Route = createFileRoute("/auth/reset-password")({
  validateSearch: zodValidator(searchSchema),
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const navigate = useNavigate()
  const { token } = Route.useSearch()
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(REDIRECT_DELAY_SECONDS)
  const [confirmPasswordBlurred, setConfirmPasswordBlurred] = useState(false)

  const form = useForm({
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
    onSubmit: async ({ value }) => {
      setError(null)
      if (!token) {
        setError("Invalid reset link")
        return
      }
      const result = await resetPassword({
        newPassword: value.password,
        token,
      })
      if (result.error) {
        setError(result.error.message ?? "Failed to reset password")
      } else {
        setSuccess(true)
      }
    },
  })

  const {
    result: strengthResult,
    updatePassword,
    preload,
  } = usePasswordStrength()

  useEffect(() => {
    if (!success) {
      return
    }

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          navigate({ to: "/auth/sign-in" })
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [success, navigate])

  const handleContinue = () => {
    navigate({ to: "/auth/sign-in" })
  }

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const password = useStore(form.store, (state) => state.values.password)
  const confirmPassword = useStore(
    form.store,
    (state) => state.values.confirmPassword
  )
  const passwordScore = strengthResult?.score ?? null
  const isPasswordWeak =
    passwordScore !== null && passwordScore < WEAK_PASSWORD_THRESHOLD
  const isPasswordLongEnough = password.length >= MIN_PASSWORD_LENGTH
  const passwordsMatch = password === confirmPassword
  const showConfirmError =
    confirmPasswordBlurred && confirmPassword.length > 0 && !passwordsMatch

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

  const canSubmit =
    isPasswordLongEnough && passwordsMatch && confirmPassword.length > 0

  if (!token) {
    return (
      <div className="mx-auto w-full max-w-sm">
        <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
          <div className="mb-6 space-y-2 text-center">
            <h1 className="font-semibold text-2xl tracking-tight">
              Invalid link
            </h1>
            <p className="text-muted-foreground text-sm">
              This password reset link is invalid or has expired.
            </p>
          </div>
          <Button asChild className="w-full">
            <LoadingLink to="/auth/forgot-password">
              Request new reset link
            </LoadingLink>
          </Button>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="mx-auto w-full max-w-sm">
        <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
          <div className="mb-6 space-y-3 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-muted">
              <CheckCircle className="size-7 text-success-muted-foreground" />
            </div>
            <h1 className="font-semibold text-2xl tracking-tight">
              Password reset
            </h1>
            <p className="text-muted-foreground text-sm">
              Your password has been reset successfully. Sign in with your new
              password to continue.
            </p>
            <p className="text-muted-foreground text-sm">
              Redirecting to sign in in {countdown} second
              {countdown !== 1 ? "s" : ""}...
            </p>
          </div>
          <Button className="w-full" onClick={handleContinue}>
            Sign in now
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
        <div className="mb-6 space-y-2 text-center">
          <h1 className="font-semibold text-2xl tracking-tight">
            Reset password
          </h1>
          <p className="text-muted-foreground text-sm">
            Enter your new password below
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
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">New password</Label>
            </div>
            <PasswordInput
              autoComplete="new-password"
              autoFocus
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

          <form.Field name="confirmPassword">
            {(field) => (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                </div>
                <PasswordInput
                  autoComplete="new-password"
                  id="confirmPassword"
                  name="confirmPassword"
                  onBlur={() => {
                    field.handleBlur()
                    setConfirmPasswordBlurred(true)
                  }}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="••••••••"
                  value={field.state.value}
                />
                <div
                  aria-live="polite"
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-200",
                    showConfirmError
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <p className="overflow-hidden text-destructive text-xs">
                    Passwords do not match
                  </p>
                </div>
              </div>
            )}
          </form.Field>

          <FormError message={error} />

          <LoadingButton
            className="w-full"
            disabled={!canSubmit}
            isLoading={isSubmitting}
            loadingText="Resetting..."
            minDisplayMs={400}
            type="submit"
          >
            Reset password
          </LoadingButton>
        </form>
      </div>
    </div>
  )
}
