import type { client } from "#lib/api-client"

export type ChatListResponse = Awaited<ReturnType<typeof client.chat.list>>
export type ChatItem = ChatListResponse["items"][number]

export const DEFAULT_CHAT_TITLE = "New chat"
