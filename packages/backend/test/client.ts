import { SELF } from "cloudflare:test"
import { contract } from "@cutsheet/core/contract"
import { createORPCClient } from "@orpc/client"
import type { ContractRouterClient } from "@orpc/contract"
import type { JsonifiedClient } from "@orpc/openapi-client"
import { OpenAPILink } from "@orpc/openapi-client/fetch"

export const TEST_ORIGIN = "http://localhost:3000"

export function nonExistentId(prefix: string): string {
  return `${prefix}_00000000000000000000000000`
}

type Client = JsonifiedClient<ContractRouterClient<typeof contract>>

export function createTestClient(options: { cookie?: string } = {}): Client {
  return createORPCClient(
    new OpenAPILink(contract, {
      url: `${TEST_ORIGIN}/api`,
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        SELF.fetch(new Request(input, init)),
      headers: () => ({
        Origin: TEST_ORIGIN,
        ...(options.cookie ? { Cookie: options.cookie } : {}),
      }),
    })
  )
}

export interface AuthenticatedTestClient {
  client: Client
  userId: string
  email: string
  password: string
  cookie: string
}

export async function createAuthenticatedClient(
  emailPrefix = "test"
): Promise<AuthenticatedTestClient> {
  const email = `${emailPrefix}-${crypto.randomUUID()}@example.com`
  const password = "testpassword123"

  const response = await SELF.fetch(`${TEST_ORIGIN}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: TEST_ORIGIN },
    body: JSON.stringify({ name: "Test User", email, password }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Signup failed (${response.status}): ${body}`)
  }

  const cookie = response.headers.get("set-cookie")
  if (!cookie) {
    throw new Error("No session cookie returned from sign-up")
  }

  const data = (await response.json()) as { user: { id: string } }

  return {
    client: createTestClient({ cookie }),
    userId: data.user.id,
    email,
    password,
    cookie,
  }
}

export async function uploadAvatar(
  cookie: string,
  imageBuffer: ArrayBuffer,
  mimeType = "image/png"
): Promise<{
  response: Response
  data: { avatarHash: string; avatarPlaceholder: string; avatarUrl: string }
}> {
  const formData = new FormData()
  formData.append(
    "file",
    new Blob([imageBuffer], { type: mimeType }),
    "avatar.png"
  )

  const response = await SELF.fetch(`${TEST_ORIGIN}/api/avatar`, {
    method: "POST",
    headers: { Cookie: cookie, Origin: TEST_ORIGIN },
    body: formData,
  })

  const data = (await response.json()) as {
    avatarHash: string
    avatarPlaceholder: string
    avatarUrl: string
  }
  return { response, data }
}

function intToBytes(n: number): [number, number, number, number] {
  const b0 = Math.floor(n / 16_777_216) % 256
  const b1 = Math.floor(n / 65_536) % 256
  const b2 = Math.floor(n / 256) % 256
  const b3 = n % 256
  return [b0, b1, b2, b3]
}

export function createTestPng(width = 256, height = 256): ArrayBuffer {
  const png = new Uint8Array([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    0x00,
    0x00,
    0x00,
    0x0d,
    0x49,
    0x48,
    0x44,
    0x52,
    ...intToBytes(width),
    ...intToBytes(height),
    0x08,
    0x06,
    0x00,
    0x00,
    0x00,
    0x1f,
    0x15,
    0xc4,
    0x89,
    0x00,
    0x00,
    0x00,
    0x0a,
    0x49,
    0x44,
    0x41,
    0x54,
    0x78,
    0x9c,
    0x63,
    0x00,
    0x01,
    0x00,
    0x00,
    0x05,
    0x00,
    0x01,
    0x00,
    0x00,
    0x00,
    0x00,
    0x49,
    0x45,
    0x4e,
    0x44,
    0xae,
    0x42,
    0x60,
    0x82,
  ])

  return png.buffer.slice(
    png.byteOffset,
    png.byteOffset + png.byteLength
  ) as ArrayBuffer
}
