import { env } from "cloudflare:workers"
import { contract } from "@cutsheet/core/contract"
import { createORPCClient } from "@orpc/client"
import type { ContractRouterClient } from "@orpc/contract"
import type { JsonifiedClient } from "@orpc/openapi-client"
import { OpenAPILink } from "@orpc/openapi-client/fetch"
import { createTanstackQueryUtils } from "@orpc/tanstack-query"
import { createIsomorphicFn } from "@tanstack/react-start"
import { getRequestHeaders } from "@tanstack/react-start/server"

type Client = JsonifiedClient<ContractRouterClient<typeof contract>>

const getClient = createIsomorphicFn()
  .client(
    (): Client =>
      createORPCClient(
        new OpenAPILink(contract, {
          url: `${window.location.origin}/api`,
        })
      )
  )
  .server(
    (): Client =>
      createORPCClient(
        new OpenAPILink(contract, {
          url: "http://backend/api",
          fetch: (input, init) => env.backend.fetch(new Request(input, init)),
          headers: () => {
            const headers = getRequestHeaders()
            return Object.fromEntries(headers.entries())
          },
        })
      )
  )

export const client: Client = getClient()

export const orpc = createTanstackQueryUtils(client)

export const chatsQueryOptions = orpc.chat.list.queryOptions({
  input: { limit: 100 },
})
