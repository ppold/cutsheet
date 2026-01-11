import type { UIMessage } from "ai"
import { generateTypeId, type TypeId } from "../../typeid"

export const MESSAGE_ID_PREFIX = "msg" as const

export type MessageId = TypeId<typeof MESSAGE_ID_PREFIX>

export function generateMessageId(): MessageId {
  return generateTypeId(MESSAGE_ID_PREFIX)
}

export type { UIMessage } from "ai"
export type MessagePart = UIMessage["parts"][number]

export type TextPart = Extract<MessagePart, { type: "text" }>

export function isTextPart(part: MessagePart): part is TextPart {
  return part.type === "text"
}
