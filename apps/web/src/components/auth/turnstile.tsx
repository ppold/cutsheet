import { useState } from "react"

export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY

export function useTurnstile() {
  const [token, setToken] = useState<string | null>(null)

  return {
    token,
    setToken,
    isReady: !TURNSTILE_SITE_KEY || Boolean(token),
    headers: (token ? { "x-captcha-response": token } : {}) as Record<
      string,
      string
    >,
    reset: () => setToken(null),
  }
}
