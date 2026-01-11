import { useForm, useStore } from "@tanstack/react-form"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Mail, User } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { AvatarUpload } from "#components/avatar-upload"
import { Badge } from "#components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card"
import { FormError } from "#components/ui/form-error"
import { Input } from "#components/ui/input"
import { Label } from "#components/ui/label"
import { LoadingButton } from "#components/ui/loading-button"
import { authClient, SESSION_QUERY_KEY, useSession } from "#lib/auth-client"
import { FormField, fieldValidators } from "#lib/form"

export function ProfileSection() {
  const { data: session } = useSession()
  const user = session?.user
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const form = useForm({
    defaultValues: {
      name: user?.name ?? "",
    },
    onSubmit: async ({ value }) => {
      setError(null)
      const result = await authClient.updateUser({ name: value.name })
      if (result.error) {
        setError(result.error.message ?? "Failed to update profile")
      } else {
        toast.success("Profile updated")
        queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
      }
    },
  })

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)

  const sendVerificationMutation = useMutation({
    mutationFn: () =>
      authClient.sendVerificationEmail({
        email: user?.email ?? "",
        callbackURL: "/auth/verify-email",
      }),
    onSuccess: (result) => {
      if (result.error) {
        toast.error(result.error.message ?? "Failed to send verification email")
      } else {
        toast.success("Verification email sent")
      }
    },
  })

  if (!user) {
    return null
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="size-5" />
            Profile Information
          </CardTitle>
          <CardDescription>Update your profile details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              e.stopPropagation()
              form.handleSubmit()
            }}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Avatar</Label>
              </div>
              <AvatarUpload
                avatarHash={user.avatarHash ?? null}
                avatarOrigin={user.avatarOrigin ?? null}
                avatarPlaceholder={user.avatarPlaceholder ?? null}
                name={user.name}
                oauthImage={user.image ?? null}
                userId={user.id}
              />
            </div>

            <form.Field name="name" validators={fieldValidators.name}>
              {(field) => (
                <FormField
                  disabled={isSubmitting}
                  field={field}
                  label="Name"
                  placeholder="Your name"
                />
              )}
            </form.Field>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="email">Email</Label>
              </div>
              <div className="flex items-center gap-3">
                <Input
                  autoComplete="email"
                  disabled
                  id="email"
                  name="email"
                  value={user.email}
                />
                {user.emailVerified ? (
                  <Badge variant="success">
                    <Mail />
                    Verified
                  </Badge>
                ) : (
                  <LoadingButton
                    isLoading={sendVerificationMutation.isPending}
                    loadingText="Sending..."
                    onClick={() => sendVerificationMutation.mutate()}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    <Mail className="size-4" />
                    Verify
                  </LoadingButton>
                )}
              </div>
            </div>

            <FormError message={error} />

            <LoadingButton
              isLoading={isSubmitting}
              loadingText="Saving..."
              type="submit"
            >
              Save changes
            </LoadingButton>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
