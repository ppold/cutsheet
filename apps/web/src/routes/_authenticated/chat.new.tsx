import { createFileRoute } from "@tanstack/react-router"
import { ChatInput } from "#components/chat-input"
import { Skeleton } from "#components/ui/skeleton"
import { useAuthSession } from "#lib/auth-client"
import { useCreateChat } from "./-chat/chat.hooks"

export const Route = createFileRoute("/_authenticated/chat/new")({
  loader: () => ({ crumb: "New chat" }),
  pendingComponent: NewChatPending,
  component: NewChatPage,
})

function NewChatPage() {
  const { user } = useAuthSession()
  const { sendMessage, isPending } = useCreateChat()

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex flex-1 flex-col items-center justify-center px-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">
            Welcome, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="max-w-md text-muted-foreground">
            What would you like to talk about today?
          </p>
        </div>
      </div>

      <ChatInput
        autoFocus
        disabled={isPending}
        enableAttachments
        onSubmit={sendMessage}
        placeholder="Ask me anything..."
        status={isPending ? "streaming" : undefined}
      />
    </div>
  )
}

function NewChatPending() {
  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex flex-1 flex-col items-center justify-center px-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <Skeleton className="h-8 w-48 md:h-9 md:w-56" />
          <Skeleton className="h-5 w-64 md:w-80" />
        </div>
      </div>
      <ChatInput disabled onSubmit={() => undefined} />
    </div>
  )
}
