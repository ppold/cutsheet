import { z } from "zod"
import { ChatIdSchema } from "../chat/chat.schema"

const EventEnvelopeSchema = z.object({
  seq: z.number().int().nonnegative(),
  timestamp: z.number(),
})

const ChatTitleUpdatedEventSchema = EventEnvelopeSchema.extend({
  type: z.literal("chat.title_updated"),
  data: z.object({
    chatId: ChatIdSchema,
    title: z.string(),
  }),
})

const ChatUsageUpdatedEventSchema = EventEnvelopeSchema.extend({
  type: z.literal("chat.usage_updated"),
  data: z.object({
    chatId: ChatIdSchema,
    inputTokens: z.number(),
  }),
})

const ChannelEventSchema = z.discriminatedUnion("type", [
  ChatTitleUpdatedEventSchema,
  ChatUsageUpdatedEventSchema,
])

export type ChannelEvent = z.infer<typeof ChannelEventSchema>

export type ChannelEventType = ChannelEvent["type"]

export type ChannelEventByType<T extends ChannelEventType> = Extract<
  ChannelEvent,
  { type: T }
>

export interface BroadcastResult {
  sent: number
  failed: number
  errors: string[]
}

export interface ChannelState {
  nextSeq: number
  replayBuffer: ChannelEvent[]
}

export const DEFAULT_REPLAY_BUFFER_SIZE = 500

export const SyncStatusSchema = z.object({
  type: z.literal("sync_status"),
  oldestSeq: z.number().int().nonnegative(),
  currentSeq: z.number().int().nonnegative(),
})

export type SyncStatus = z.infer<typeof SyncStatusSchema>

export const ChannelMessageSchema = z.discriminatedUnion("type", [
  SyncStatusSchema,
  ChatTitleUpdatedEventSchema,
  ChatUsageUpdatedEventSchema,
])

export interface ChannelEventInput<
  T extends ChannelEventType = ChannelEventType,
> {
  type: T
  data: ChannelEventByType<T>["data"]
}

export function createChannelEvent<T extends ChannelEventType>(
  input: ChannelEventInput<T>,
  seq: number
): ChannelEventByType<T> {
  return {
    seq,
    timestamp: Date.now(),
    type: input.type,
    data: input.data,
  } as ChannelEventByType<T>
}
