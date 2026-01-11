import { useForm, useStore } from "@tanstack/react-form"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { AlertTriangle, Key } from "lucide-react"
import { type ChangeEvent, useMemo, useState } from "react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "#components/ui/alert-dialog"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card"
import { FormError } from "#components/ui/form-error"
import { Label } from "#components/ui/label"
import { LoadingButton } from "#components/ui/loading-button"
import { PasswordInput } from "#components/ui/password-input"
import { Separator } from "#components/ui/separator"
import { usePasswordStrength } from "#hooks/use-password-strength"
import { authClient, SESSION_QUERY_KEY, signOut } from "#lib/auth-client"
import { FormField, fieldValidators } from "#lib/form"
import {
  MIN_PASSWORD_LENGTH,
  WEAK_PASSWORD_THRESHOLD,
} from "#lib/password-strength"
import { cn } from "#lib/utils"

export function SecuritySection() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [confirmPasswordBlurred, setConfirmPasswordBlurred] = useState(false)

  const form = useForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    onSubmit: async ({ value }) => {
      setError(null)
      const result = await authClient.changePassword({
        currentPassword: value.currentPassword,
        newPassword: value.newPassword,
        revokeOtherSessions: true,
      })
      if (result.error) {
        setError(result.error.message ?? "Failed to change password")
      } else {
        toast.success("Password changed successfully")
        form.reset()
        resetPasswordStrength()
        setConfirmPasswordBlurred(false)
      }
    },
  })

  const {
    result: strengthResult,
    updatePassword,
    preload,
    reset: resetPasswordStrength,
  } = usePasswordStrength()

  const newPassword = useStore(form.store, (state) => state.values.newPassword)
  const confirmPassword = useStore(
    form.store,
    (state) => state.values.confirmPassword
  )
  const passwordScore = strengthResult?.score ?? null
  const isPasswordWeak =
    passwordScore !== null && passwordScore < WEAK_PASSWORD_THRESHOLD
  const isPasswordLongEnough = newPassword.length >= MIN_PASSWORD_LENGTH
  const passwordsMatch = newPassword === confirmPassword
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

  const handleNewPasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    form.setFieldValue("newPassword", value)
    updatePassword(value)
  }

  const handleConfirmPasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    form.setFieldValue("confirmPassword", e.target.value)
  }

  const handleConfirmPasswordBlur = () => {
    setConfirmPasswordBlurred(true)
  }

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const currentPassword = useStore(
    form.store,
    (state) => state.values.currentPassword
  )
  const canSubmit =
    currentPassword.length > 0 &&
    isPasswordLongEnough &&
    passwordsMatch &&
    confirmPassword.length > 0

  const deleteAccountMutation = useMutation({
    mutationFn: () => authClient.deleteUser(),
    onSuccess: async (result) => {
      if (result.error) {
        toast.error(result.error.message ?? "Failed to delete account")
      } else {
        toast.success("Account deleted")
        await signOut()
        await queryClient.resetQueries({ queryKey: SESSION_QUERY_KEY })
        navigate({ to: "/" })
      }
    },
    onError: () => {
      toast.error("Failed to delete account")
    },
  })

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="size-5" />
            Change Password
          </CardTitle>
          <CardDescription>
            Update your password to keep your account secure
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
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
            <form.Field
              name="currentPassword"
              validators={fieldValidators.currentPassword}
            >
              {(field) => (
                <FormField
                  field={field}
                  label="Current password"
                  placeholder="••••••••"
                  type="password"
                />
              )}
            </form.Field>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="newPassword">New password</Label>
              </div>
              <PasswordInput
                autoComplete="new-password"
                feedback={feedback}
                id="newPassword"
                name="newPassword"
                onChange={handleNewPasswordChange}
                onFocus={preload}
                placeholder="••••••••"
                score={passwordScore}
                showStrengthMeter={newPassword.length > 0}
                value={newPassword}
              />
              <div
                aria-live="polite"
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-200",
                  newPassword.length > 0 && !isPasswordLongEnough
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

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="confirmPassword">Confirm new password</Label>
              </div>
              <PasswordInput
                autoComplete="new-password"
                id="confirmPassword"
                name="confirmPassword"
                onBlur={handleConfirmPasswordBlur}
                onChange={handleConfirmPasswordChange}
                placeholder="••••••••"
                value={confirmPassword}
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

            <FormError message={error} />

            <LoadingButton
              disabled={!canSubmit}
              isLoading={isSubmitting}
              loadingText="Changing..."
              type="submit"
            >
              Change password
            </LoadingButton>
          </form>
        </CardContent>
      </Card>

      <Separator className="my-6" />

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="size-5" />
            Danger Zone
          </CardTitle>
          <CardDescription>
            Permanently delete your account and all associated data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <LoadingButton
                isLoading={deleteAccountMutation.isPending}
                variant="destructive"
              >
                Delete account
              </LoadingButton>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete
                  your account and remove all your data including chats and
                  messages.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleteAccountMutation.isPending}>
                  Cancel
                </AlertDialogCancel>
                <LoadingButton
                  isLoading={deleteAccountMutation.isPending}
                  loadingText="Deleting..."
                  onClick={() => deleteAccountMutation.mutate()}
                  variant="destructive"
                >
                  Delete account
                </LoadingButton>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  )
}
