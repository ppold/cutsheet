import { useForm, useStore } from "@tanstack/react-form"
import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { zodValidator } from "@tanstack/zod-adapter"
import { useState } from "react"
import { z } from "zod"
import { FormError } from "#components/ui/form-error"
import { LoadingButton } from "#components/ui/loading-button"
import { LoadingLink } from "#components/ui/loading-link"
import {
  SESSION_QUERY_KEY,
  sessionQueryOptions,
  signIn,
} from "#lib/auth-client"
import { FormField, fieldValidators } from "#lib/form"

const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute("/auth/sign-in")({
  validateSearch: zodValidator(searchSchema),
  component: SignInPage,
})

function SignInPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { redirect: redirectTo } = Route.useSearch()
  const [error, setError] = useState<string | null>(null)
  const [isNavigating, setIsNavigating] = useState(false)

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        const result = await signIn.email({
          email: value.email,
          password: value.password,
        })
        if (result.error) {
          setError(result.error.message ?? "Sign in failed")
        } else {
          setIsNavigating(true)
          await queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
          await queryClient.fetchQuery(sessionQueryOptions)
          navigate({ to: redirectTo ?? "/chat/new" })
        }
      } catch {
        setError("An unexpected error occurred")
        setIsNavigating(false)
      }
    },
  })

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const isLoading = isSubmitting || isNavigating

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
        <div className="mb-6 space-y-2 text-center">
          <h1 className="font-semibold text-2xl tracking-tight">
            Welcome back
          </h1>
          <p className="text-muted-foreground text-sm">
            Sign in to your account to continue
          </p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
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

          <form.Field
            name="password"
            validators={fieldValidators.currentPassword}
          >
            {(field) => (
              <FormField
                field={field}
                label="Password"
                labelExtra={
                  <LoadingLink
                    className="text-muted-foreground text-xs transition-colors hover:text-primary"
                    tabIndex={-1}
                    to="/auth/forgot-password"
                  >
                    Forgot password?
                  </LoadingLink>
                }
                placeholder="••••••••"
                type="password"
              />
            )}
          </form.Field>

          <FormError message={error} />

          <LoadingButton
            className="w-full"
            isLoading={isLoading}
            loadingText="Signing in..."
            minDisplayMs={400}
            type="submit"
          >
            Sign in
          </LoadingButton>
        </form>

        <p className="mt-6 text-center text-muted-foreground text-sm">
          Don't have an account?{" "}
          <LoadingLink
            className="font-medium text-primary transition-colors hover:text-primary/80"
            search={{ redirect: redirectTo }}
            to="/auth/sign-up"
          >
            Sign up
          </LoadingLink>
        </p>
      </div>
    </div>
  )
}
