import { SIDEBAR_COOKIE_NAME } from "#lib/sidebar-constants"

const SIDEBAR_COOKIE_REGEX = new RegExp(
  `(?:^|; )${SIDEBAR_COOKIE_NAME}=([^;]*)`
)

export function parseSidebarCookie(cookie: string): boolean {
  const match = cookie.match(SIDEBAR_COOKIE_REGEX)
  return match?.[1] !== "false"
}

export function getClientSidebarState(): boolean {
  if (typeof document === "undefined") {
    return true
  }
  return parseSidebarCookie(document.cookie)
}
