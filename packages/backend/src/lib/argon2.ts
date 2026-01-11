const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 128

interface HashResponse {
  hash: string
}

interface VerifyResponse {
  matches: boolean
}

export async function hashPassword(
  argon2: Fetcher,
  password: string
): Promise<string> {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
    )
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new Error(`Password exceeds maximum length of ${MAX_PASSWORD_LENGTH}`)
  }
  const normalized = password.normalize("NFKC")
  const response = await argon2.fetch("http://internal/hash", {
    method: "POST",
    body: JSON.stringify({ password: normalized }),
  })

  if (!response.ok) {
    throw new Error(`Argon2 hash failed: ${response.status}`)
  }

  const { hash } = (await response.json()) as HashResponse
  return hash
}

export async function verifyPassword(
  argon2: Fetcher,
  password: string,
  hash: string
): Promise<boolean> {
  if (password.length > MAX_PASSWORD_LENGTH) {
    return false
  }
  const normalized = password.normalize("NFKC")
  const response = await argon2.fetch("http://internal/verify", {
    method: "POST",
    body: JSON.stringify({ password: normalized, hash }),
  })

  if (!response.ok) {
    throw new Error(`Argon2 verify failed: ${response.status}`)
  }

  const { matches } = (await response.json()) as VerifyResponse
  return matches
}
