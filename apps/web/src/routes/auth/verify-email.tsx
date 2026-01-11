import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { zodValidator } from "@tanstack/zod-adapter"
import { CheckCircle, Loader2, XCircle } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { Button } from "#components/ui/button"
import { LoadingButton } from "#components/ui/loading-button"
import { LoadingLink } from "#components/ui/loading-link"
import {
  authClient,
  SESSION_QUERY_KEY,
  sessionQueryOptions,
} from "#lib/auth-client"

const searchSchema = z.object({
  token: z.string().optional(),
  error: z.string().optional(),
})

export const Route = createFileRoute("/auth/verify-email")({
  validateSearch: zodValidator(searchSchema),
  component: VerifyEmailPage,
})

type VerificationState = "loading" | "success" | "error"

function VerifyEmailPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { token, error } = Route.useSearch()
  // If no token and no error, user was redirected after successful backend verification
  const getInitialState = (): VerificationState => {
    if (error) {
      return "error"
    }
    if (token) {
      return "loading"
    }
    return "success"
  }
  const initialState = getInitialState()
  const [state, setState] = useState<VerificationState>(initialState)
  const [isNavigating, setIsNavigating] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const handleContinue = useCallback(async () => {
    setIsNavigating(true)
    await queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
    await queryClient.fetchQuery(sessionQueryOptions)
    navigate({ to: "/chat/new" })
  }, [queryClient, navigate])

  useEffect(() => {
    if (!token) {
      return
    }

    const verify = async () => {
      try {
        const result = await authClient.verifyEmail({ query: { token } })
        if (result.error) {
          setState("error")
          toast.error(result.error.message ?? "Verification failed")
        } else {
          setState("success")
        }
      } catch {
        setState("error")
        toast.error("Verification failed")
      }
    }

    verify()
  }, [token])

  useEffect(() => {
    if (state === "success") {
      buttonRef.current?.focus()
    }
  }, [state])

  if (state === "loading") {
    return (
      <div className="mx-auto w-full max-w-sm">
        <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
          <div className="space-y-3 text-center">
            <div className="mx-auto flex size-14 items-center justify-center">
              <Loader2 className="size-8 animate-spin text-primary" />
            </div>
            <h1 className="font-semibold text-2xl tracking-tight">
              Verifying email...
            </h1>
            <p className="text-muted-foreground text-sm">
              Please wait while we verify your email address.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (state === "success") {
    return (
      <div className="mx-auto w-full max-w-sm">
        <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
          <div className="mb-6 space-y-3 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-muted">
              <CheckCircle className="size-7 text-success-muted-foreground" />
            </div>
            <h1 className="font-semibold text-2xl tracking-tight">
              Email verified
            </h1>
            <p className="text-muted-foreground text-sm">
              Your email has been verified successfully. You can now use all
              features.
            </p>
          </div>
          <LoadingButton
            className="w-full"
            isLoading={isNavigating}
            loadingText="Continuing..."
            onClick={handleContinue}
            ref={buttonRef}
          >
            Continue to app
          </LoadingButton>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="rounded-xl border bg-card/50 p-6 shadow-sm backdrop-blur-sm md:p-8">
        <div className="mb-6 space-y-3 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive-muted">
            <XCircle className="size-7 text-destructive-muted-foreground" />
          </div>
          <h1 className="font-semibold text-2xl tracking-tight">
            Verification failed
          </h1>
          <p className="text-muted-foreground text-sm">
            This verification link may have expired. Please request a new one.
          </p>
        </div>
        <div className="space-y-3">
          <Button asChild className="w-full">
            <LoadingLink search={{ tab: "profile" }} to="/settings">
              Request new link
            </LoadingLink>
          </Button>
          <Button asChild className="w-full" variant="outline">
            <LoadingLink to="/auth/sign-in">Sign in</LoadingLink>
          </Button>
        </div>
      </div>
    </div>
  )
}
