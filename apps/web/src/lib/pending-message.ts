import type { ChatMessage } from "#routes/_authenticated/-chat/chat.hooks"

let pendingFirstMessage: ChatMessage | undefined

export function setPendingFirstMessage(message: ChatMessage) {
  pendingFirstMessage = message
}

export function getPendingFirstMessage(): ChatMessage | undefined {
  return pendingFirstMessage
}

export function consumePendingFirstMessage(): ChatMessage | undefined {
  const message = pendingFirstMessage
  pendingFirstMessage = undefined
  return message
}
