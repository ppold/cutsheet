import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { LogOut, Monitor } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "#components/ui/alert-dialog"
import { Badge } from "#components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card"
import { EmptyState } from "#components/ui/empty-state"
import { LoadingButton } from "#components/ui/loading-button"
import { Separator } from "#components/ui/separator"
import {
  authClient,
  SESSION_QUERY_KEY,
  sessionsQueryOptions,
  signOut,
} from "#lib/auth-client"

function getBrowserName(ua: string): string {
  if (ua.includes("Edg")) {
    return "Edge"
  }
  if (ua.includes("Chrome")) {
    return "Chrome"
  }
  if (ua.includes("Firefox")) {
    return "Firefox"
  }
  if (ua.includes("Safari")) {
    return "Safari"
  }
  return "Browser"
}

function formatSessionDate(date: Date): string {
  return new Date(date).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function SessionsSection() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: sessions } = useSuspenseQuery(sessionsQueryOptions)

  const revokeAllMutation = useMutation({
    mutationFn: () => authClient.revokeSessions(),
    onSuccess: async (result) => {
      if (result.error) {
        toast.error(result.error.message ?? "Failed to revoke sessions")
      } else {
        toast.success("All other sessions have been logged out")
        await signOut()
        await queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
        navigate({ to: "/auth/sign-in" })
      }
    },
    onError: () => {
      toast.error("Failed to revoke sessions")
    },
  })

  const renderSessionsList = () => {
    if (sessions.length === 0) {
      return (
        <EmptyState
          description="Your active sessions will appear here"
          icon={Monitor}
          size="sm"
          title="No active sessions"
        />
      )
    }

    return (
      <div className="space-y-3">
        {sessions.map((session, index) => (
          <div
            className="flex items-center gap-4 rounded-lg border bg-muted/30 p-4 transition-colors hover:bg-muted/50"
            key={session.id}
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Monitor className="size-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-3">
                <p className="truncate font-medium text-sm">
                  {session.userAgent
                    ? getBrowserName(session.userAgent)
                    : "Unknown device"}
                </p>
                {index === 0 && (
                  <Badge size="sm" variant="success">
                    Current
                  </Badge>
                )}
              </div>
              <p className="truncate text-muted-foreground text-xs">
                {session.ipAddress ?? "Unknown IP"} &bull; Created{" "}
                {formatSessionDate(session.createdAt)}
              </p>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Monitor className="size-5" />
            Active Sessions
          </CardTitle>
          <CardDescription>
            Manage your active sessions across devices
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {renderSessionsList()}

          <Separator className="my-6" />

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <LoadingButton
                isLoading={revokeAllMutation.isPending}
                loadingText="Logging out..."
                variant="outline"
              >
                <LogOut className="mr-2 size-4" />
                Log out all sessions
              </LoadingButton>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Log out all sessions?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will log you out from all devices including this one.
                  You'll need to sign in again.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => revokeAllMutation.mutate()}>
                  Log out all
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  )
}
