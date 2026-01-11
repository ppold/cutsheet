import type { VariantProps } from "class-variance-authority"
import { Check, Loader2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button, type buttonVariants } from "./button"

interface LoadingButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean
  loadingText?: string
  minDisplayMs?: number
  showSuccess?: boolean
}

function useMinDisplayLoading(
  loading: boolean,
  minDisplayMs: number | undefined,
  showSuccess: boolean
) {
  const [displayLoading, setDisplayLoading] = useState(false)
  const [showSuccessState, setShowSuccessState] = useState(false)
  const loadingStartRef = useRef<number | null>(null)
  const wasLoadingRef = useRef(false)

  useEffect(() => {
    if (loading && !wasLoadingRef.current) {
      loadingStartRef.current = Date.now()
      setDisplayLoading(true)
      wasLoadingRef.current = true
      return
    }

    if (!loading && wasLoadingRef.current) {
      const elapsed = loadingStartRef.current
        ? Date.now() - loadingStartRef.current
        : 0
      const remaining = minDisplayMs ? Math.max(0, minDisplayMs - elapsed) : 0

      const finishLoading = () => {
        setDisplayLoading(false)
        wasLoadingRef.current = false
        loadingStartRef.current = null
        if (showSuccess) {
          setShowSuccessState(true)
          setTimeout(() => setShowSuccessState(false), 1000)
        }
      }

      if (remaining > 0) {
        const timer = setTimeout(finishLoading, remaining)
        return () => clearTimeout(timer)
      }

      finishLoading()
    }
  }, [loading, minDisplayMs, showSuccess])

  return { displayLoading, showSuccessState }
}

function ButtonIcon({
  showSuccess,
  isLoading,
}: {
  showSuccess: boolean
  isLoading: boolean
}) {
  if (showSuccess) {
    return <Check aria-hidden="true" className="size-4 animate-success-pop" />
  }
  if (isLoading) {
    return <Loader2 aria-hidden="true" className="size-4 animate-spin" />
  }
  return null
}

function getButtonText(
  isLoading: boolean,
  showSuccess: boolean,
  loadingText: string | undefined,
  children: React.ReactNode
) {
  if (isLoading && loadingText) {
    return loadingText
  }
  if (showSuccess) {
    return "Done"
  }
  return children
}

export function LoadingButton({
  isLoading = false,
  loadingText,
  minDisplayMs,
  showSuccess = false,
  children,
  disabled,
  ...props
}: LoadingButtonProps) {
  const { displayLoading, showSuccessState } = useMinDisplayLoading(
    isLoading,
    minDisplayMs,
    showSuccess
  )

  const isShowingLoading = displayLoading || isLoading

  return (
    <Button disabled={disabled || isShowingLoading} {...props}>
      <ButtonIcon isLoading={isShowingLoading} showSuccess={showSuccessState} />
      {getButtonText(isShowingLoading, showSuccessState, loadingText, children)}
    </Button>
  )
}
