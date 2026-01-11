import {
  type BroadcastResult,
  type ChannelEvent,
  type ChannelEventByType,
  type ChannelEventInput,
  type ChannelEventType,
  type ChannelState,
  createChannelEvent,
  DEFAULT_REPLAY_BUFFER_SIZE,
  type SyncStatus,
} from "@cutsheet/core/features/pubsub/pubsub.schema"
import { type Connection, type ConnectionContext, Server } from "partyserver"
import { getLogger } from "#lib/logger"
import type { WorkerEnv } from "../../env"

const logger = getLogger(["pubsub", "user-channel"])

interface UserChannelStub {
  fetch(request: Request): Promise<Response>
}

interface PubsubEnv {
  USER_CHANNEL?: DurableObjectNamespace<UserChannel>
}

function getUserChannelStub(
  env: PubsubEnv,
  userId: string
): UserChannelStub | undefined {
  const namespace = env.USER_CHANNEL
  if (!namespace) {
    return undefined
  }
  const id = namespace.idFromName(userId)
  return namespace.get(id)
}

export async function publishToUserChannel<T extends ChannelEventType>(
  env: PubsubEnv,
  userId: string,
  type: T,
  data: ChannelEventByType<T>["data"]
): Promise<BroadcastResult | null> {
  const stub = getUserChannelStub(env, userId)
  if (!stub) {
    return null
  }

  const response = await stub.fetch(
    new Request("https://internal/broadcast", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-partykit-room": userId,
        "x-partykit-namespace": "user-channel",
      },
      body: JSON.stringify({ type, data }),
    })
  )

  if (!response.ok) {
    const error = await response.text()
    return { sent: 0, failed: 1, errors: [error] }
  }

  return response.json() as Promise<BroadcastResult>
}

interface ConnectionState {
  visitorId: string
}

const STORAGE_KEYS = {
  channelState: "channel:state",
} as const

/**
 * Real-time channel for pushing events to connected clients.
 * Uses Durable Object hibernation in production to reduce costs when idle.
 */
export class UserChannel extends Server<WorkerEnv> {
  static override options = { hibernate: true }
  private channelState: ChannelState | null = null

  override async onStart(): Promise<void> {
    await this.loadChannelState()
  }

  private async loadChannelState(): Promise<ChannelState> {
    if (this.channelState) {
      return this.channelState
    }

    const stored = await this.ctx.storage.get<ChannelState>(
      STORAGE_KEYS.channelState
    )
    this.channelState = stored ?? {
      nextSeq: 0,
      replayBuffer: [],
    }
    return this.channelState
  }

  private async saveChannelState(): Promise<void> {
    if (this.channelState) {
      await this.ctx.storage.put(STORAGE_KEYS.channelState, this.channelState)
    }
  }

  override async onConnect(
    connection: Connection<ConnectionState>,
    ctx: ConnectionContext
  ): Promise<void> {
    const url = new URL(ctx.request.url)
    const visitorId = url.searchParams.get("visitorId") ?? crypto.randomUUID()
    const lastSeqParam = url.searchParams.get("lastSeq")
    const lastSeq = lastSeqParam ? Number.parseInt(lastSeqParam, 10) : -1

    for (const existingConn of this.getConnections<ConnectionState>()) {
      if (
        existingConn.state?.visitorId === visitorId &&
        existingConn.id !== connection.id
      ) {
        existingConn.close(4000, "Superseded by new connection")
      }
    }

    connection.setState({ visitorId })

    await this.sendSyncStatusAndReplay(connection, lastSeq)
  }

  private async sendSyncStatusAndReplay(
    connection: Connection<ConnectionState>,
    lastSeq: number
  ): Promise<void> {
    const state = await this.loadChannelState()
    const oldestSeq = state.replayBuffer[0]?.seq ?? state.nextSeq

    const syncStatus: SyncStatus = {
      type: "sync_status",
      oldestSeq,
      currentSeq: state.nextSeq,
    }
    connection.send(JSON.stringify(syncStatus))

    if (lastSeq >= 0) {
      await this.replayMissedEvents(connection, lastSeq)
    }
  }

  private async replayMissedEvents(
    connection: Connection<ConnectionState>,
    lastSeq: number
  ): Promise<void> {
    const state = await this.loadChannelState()
    const missedEvents = state.replayBuffer.filter((e) => e.seq > lastSeq)

    for (const event of missedEvents) {
      try {
        connection.send(JSON.stringify(event))
      } catch {
        break
      }
    }
  }

  override onMessage(
    connection: Connection<ConnectionState>,
    message: string | ArrayBuffer
  ): void {
    if (message === "ping") {
      connection.send("pong")
    }
  }

  override onClose(): void {
    return
  }

  override onError(
    connection: Connection<ConnectionState>,
    error: unknown
  ): void {
    const state = connection.state
    const message = error instanceof Error ? error.message : String(error)
    logger.error`WebSocket error: visitorId=${state?.visitorId} error=${message}`
  }

  override async onRequest(request: Request): Promise<Response> {
    if (request.method === "POST") {
      try {
        const input = (await request.json()) as ChannelEventInput
        const result = await this.publishEvent(input)
        return Response.json(result)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return Response.json({ error: message }, { status: 400 })
      }
    }

    if (request.method === "GET") {
      const state = await this.loadChannelState()
      return Response.json({
        nextSeq: state.nextSeq,
        bufferSize: state.replayBuffer.length,
        connections: this.getConnectionCount(),
      })
    }

    return new Response("Not found", { status: 404 })
  }

  async publishEvent(input: ChannelEventInput): Promise<BroadcastResult> {
    const state = await this.loadChannelState()

    const seq = state.nextSeq
    state.nextSeq = seq + 1
    const event = createChannelEvent(input, seq)

    state.replayBuffer.push(event)
    if (state.replayBuffer.length > DEFAULT_REPLAY_BUFFER_SIZE) {
      state.replayBuffer = state.replayBuffer.slice(-DEFAULT_REPLAY_BUFFER_SIZE)
    }

    await this.saveChannelState()

    return this.broadcastToConnections(event)
  }

  private broadcastToConnections(event: ChannelEvent): BroadcastResult {
    const payload = JSON.stringify(event)
    let sent = 0
    let failed = 0
    const errors: string[] = []

    for (const connection of this.getConnections()) {
      try {
        connection.send(payload)
        sent++
      } catch (error) {
        failed++
        const message = error instanceof Error ? error.message : String(error)
        errors.push(message)
        logger.error`Broadcast failed for event ${event.type}: ${message}`
      }
    }

    return { sent, failed, errors }
  }

  getConnectionCount(): number {
    return [...this.getConnections()].length
  }
}

/**
 * Development variant with hibernation disabled.
 * Keeps the DO awake for easier debugging and faster reconnects during local dev.
 * Selected via `app.local` in alchemy.run.ts.
 */
export class UserChannelDev extends UserChannel {
  static override options = { hibernate: false }
}
