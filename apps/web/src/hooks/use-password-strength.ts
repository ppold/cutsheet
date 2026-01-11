import type { ZxcvbnResult } from "@zxcvbn-ts/core"
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
} from "react"
import { checkPasswordStrength, initZxcvbn } from "#lib/password-strength"

export function usePasswordStrength(userInputs: string[] = []) {
  const [password, setPassword] = useState("")
  const [result, setResult] = useState<ZxcvbnResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const deferredPassword = useDeferredValue(password)
  const userInputsRef = useRef(userInputs)
  userInputsRef.current = userInputs

  const preload = useCallback(async () => {
    await initZxcvbn()
  }, [])

  useEffect(() => {
    if (deferredPassword.length === 0) {
      setResult(null)
      return
    }

    let cancelled = false
    setIsLoading(true)

    checkPasswordStrength(deferredPassword, userInputsRef.current).then(
      (strength) => {
        if (!cancelled) {
          setResult(strength)
          setIsLoading(false)
        }
      }
    )

    return () => {
      cancelled = true
    }
  }, [deferredPassword])

  const updatePassword = useCallback((value: string) => {
    setPassword(value)
  }, [])

  const reset = useCallback(() => {
    setPassword("")
    setResult(null)
  }, [])

  return { password, result, isLoading, preload, updatePassword, reset }
}
