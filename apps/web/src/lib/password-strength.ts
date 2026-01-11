import type { ZxcvbnResult } from "@zxcvbn-ts/core"

export const MIN_PASSWORD_LENGTH = 8
export const WEAK_PASSWORD_THRESHOLD = 3

let initialized = false
let cachedZxcvbn:
  | ((password: string, userInputs?: string[]) => ZxcvbnResult)
  | null = null

export async function initZxcvbn(): Promise<void> {
  if (initialized) {
    return
  }

  const [{ zxcvbn, zxcvbnOptions }, common, en] = await Promise.all([
    import("@zxcvbn-ts/core"),
    import("@zxcvbn-ts/language-common"),
    import("@zxcvbn-ts/language-en"),
  ])

  zxcvbnOptions.setOptions({
    dictionary: { ...common.dictionary, ...en.dictionary },
    graphs: common.adjacencyGraphs,
    translations: en.translations,
  })

  cachedZxcvbn = zxcvbn
  initialized = true
}

export async function checkPasswordStrength(
  password: string,
  userInputs: string[] = []
): Promise<ZxcvbnResult | null> {
  if (password.length === 0) {
    return null
  }

  await initZxcvbn()

  if (!cachedZxcvbn) {
    return null
  }

  return cachedZxcvbn(password, userInputs.filter(Boolean))
}
