import type { ChatStatus } from "ai"
import { ArrowUp } from "lucide-react"
import { PromptInputSubmit } from "#components/ai-elements/prompt-input"

interface ChatSubmitButtonProps {
  status?: ChatStatus
}

export function ChatSubmitButton({ status }: ChatSubmitButtonProps) {
  const isIdle = !status || status === "ready"

  return (
    <PromptInputSubmit
      className="size-8 rounded-lg shadow-sm transition-all duration-normal"
      status={status}
    >
      {isIdle ? <ArrowUp className="size-4" /> : null}
    </PromptInputSubmit>
  )
}
