import type { HTMLAttributes } from "react"

export function Streamdown({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children?: string }) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  )
}
