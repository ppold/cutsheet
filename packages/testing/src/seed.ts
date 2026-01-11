import type { TestUser } from "./user"

export interface SeededUser extends TestUser {
  id: string
}

export interface SeededUserWithSession extends SeededUser {
  sessionToken: string
  signedSessionToken: string
}

export const SESSION_COOKIE_NAME = "better-auth.session_token"

function parseCookie(setCookie: string, name: string): string | null {
  const match = setCookie.match(new RegExp(`${name}=([^;]+)`))
  return match?.[1] ?? null
}

export async function seedUserWithSession(
  userData: TestUser,
  baseURL: string
): Promise<SeededUserWithSession> {
  const response = await fetch(`${baseURL}/api/auth/sign-up/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: baseURL,
    },
    body: JSON.stringify({
      name: userData.name,
      email: userData.email,
      password: userData.password,
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Failed to create user: ${response.status} ${text}`)
  }

  const data: { user: { id: string } } = await response.json()

  const setCookie = response.headers.get("set-cookie")
  if (!setCookie) {
    throw new Error("No session cookie returned (is autoSignIn disabled?)")
  }

  const signedSessionToken = parseCookie(setCookie, SESSION_COOKIE_NAME)
  if (!signedSessionToken) {
    throw new Error(`Cookie ${SESSION_COOKIE_NAME} not found in response`)
  }

  const sessionToken = decodeURIComponent(signedSessionToken).split(".")[0]
  if (!sessionToken) {
    throw new Error("Failed to extract session token from cookie")
  }

  return { id: data.user.id, ...userData, sessionToken, signedSessionToken }
}

export async function deleteUser(
  sessionToken: string,
  baseURL: string
): Promise<void> {
  const response = await fetch(`${baseURL}/api/auth/delete-user`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: baseURL,
      Cookie: `${SESSION_COOKIE_NAME}=${sessionToken}`,
    },
    body: JSON.stringify({}),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Failed to delete user: ${response.status} ${text}`)
  }
}
