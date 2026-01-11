export const KILL_SWITCH_KEYS = {
  EMAIL: "email",
} as const

export type KillSwitchKey =
  (typeof KILL_SWITCH_KEYS)[keyof typeof KILL_SWITCH_KEYS]

export async function isKillSwitchEnabled(
  kv: KVNamespace | undefined,
  key: KillSwitchKey
): Promise<boolean> {
  if (!kv) {
    return false
  }
  const value = await kv.get(key)
  return value === "true"
}
