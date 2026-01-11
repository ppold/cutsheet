import { Turnstile } from "@marsidev/react-turnstile"
import { createFileRoute } from "@tanstack/react-router"
import { zodValidator } from "@tanstack/zod-adapter"
import { ArrowLeft, Mail } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import { TURNSTILE_SITE_KEY, useTurnstile } from "#components/auth/turnstile"
import { Button } from "#components/ui/button"
import { LoadingButton } from "#components/ui/loading-button"
import { LoadingLink } from "#components/ui/loading-link"
import { authClient } from "#lib/auth-client"

const searchSchema = z.object({
  email: z.string().email(),
})

export const Route = createFileRoute("/auth/check-email")({
  validateSearch: zodValidator(searchSchema),
  component: CheckEmailPage,
})

function CheckEmailPage() {
  const { email } = Route.useSearch()
  const [isResending, setIsResending] = useState(false)
  const turnstile = useTurnstile()

  const handleResend = async () => {
    if (!turnstile.isReady) {
      return
    }
    setIsResending(true)
    try {
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL: "/auth/verify-email",
        fetchOptions: {
          headers: turnstile.headers,
        },
      })
      if (result.error) {
        toast.error(result.error.message ?? "Failed to resend email")
        turnstile.reset()
      } else {
        toast.success("Verification email sent")
      }
    } catch {
      toast.error("Failed to resend email")
      turnstile.reset()
    } finally {
      setIsResending(false)
    }
  }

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
            We sent a verification link to{" "}
            <span className="font-medium text-foreground">{email}</span>
          </p>
        </div>

        <div className="space-y-3">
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
            isLoading={isResending}
            loadingText="Sending..."
            minDisplayMs={400}
            onClick={handleResend}
            variant="outline"
          >
            Resend verification email
          </LoadingButton>

          <Button asChild className="w-full" variant="ghost">
            <LoadingLink to="/auth/sign-in">
              <ArrowLeft className="mr-2 size-4" />
              Back to sign in
            </LoadingLink>
          </Button>
        </div>

        <p className="mt-6 text-center text-muted-foreground text-xs">
          Didn't receive the email? Check your spam folder or try resending.
        </p>
      </div>
    </div>
  )
}
