import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { zodValidator } from "@tanstack/zod-adapter"
import { Keyboard, Loader2, Monitor, Shield, User } from "lucide-react"
import { Suspense } from "react"
import { z } from "zod"
import {
  Skeleton,
  SkeletonButton,
  SkeletonInput,
} from "#components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#components/ui/tabs"
import { AccessibilitySection } from "./-settings/accessibility-section"
import { ProfileSection } from "./-settings/profile-section"
import { SecuritySection } from "./-settings/security-section"
import { SessionsSection } from "./-settings/sessions-section"

const TABS = ["profile", "security", "sessions", "accessibility"] as const
type SettingsTab = (typeof TABS)[number]

const searchSchema = z.object({
  tab: z.enum(TABS).catch("profile"),
})

export const Route = createFileRoute("/_authenticated/settings")({
  validateSearch: zodValidator(searchSchema),
  loader: () => ({ crumb: "Settings" }),
  pendingComponent: SettingsPending,
  component: SettingsPage,
})

function SettingsPage() {
  const navigate = useNavigate()
  const { tab } = Route.useSearch()

  const handleTabChange = (value: string) => {
    navigate({
      to: "/settings",
      search: { tab: value as SettingsTab },
      replace: true,
    })
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-6 md:px-6 md:py-8">
        <h1 className="sr-only">Settings</h1>
        <Tabs className="space-y-6" onValueChange={handleTabChange} value={tab}>
          <TabsList className="w-full justify-start md:w-auto">
            <TabsTrigger value="profile">
              <User className="mr-2 size-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="mr-2 size-4" />
              Security
            </TabsTrigger>
            <TabsTrigger value="sessions">
              <Monitor className="mr-2 size-4" />
              Sessions
            </TabsTrigger>
            <TabsTrigger value="accessibility">
              <Keyboard className="mr-2 size-4" />
              Accessibility
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Suspense
              fallback={
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              }
            >
              <ProfileSection />
            </Suspense>
          </TabsContent>

          <TabsContent value="security">
            <SecuritySection />
          </TabsContent>

          <TabsContent value="sessions">
            <Suspense
              fallback={
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              }
            >
              <SessionsSection />
            </Suspense>
          </TabsContent>

          <TabsContent value="accessibility">
            <AccessibilitySection />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function SettingsPending() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-6 md:px-6 md:py-8">
        <div className="space-y-6">
          <Skeleton className="h-10 w-full md:w-96" />
          <div className="space-y-4 rounded-lg border p-6">
            <div className="space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-48" />
            </div>
            <div className="space-y-4 pt-4">
              <div className="flex items-start gap-4">
                <Skeleton className="size-32 shrink-0 rounded-full" />
                <div className="space-y-3">
                  <SkeletonButton />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-12" />
                <SkeletonInput />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-12" />
                <SkeletonInput />
              </div>
              <SkeletonButton />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
