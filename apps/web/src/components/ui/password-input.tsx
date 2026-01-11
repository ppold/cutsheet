import { Eye, EyeOff, Shield, ShieldAlert, ShieldCheck } from "lucide-react"
import { type ComponentProps, useMemo, useState } from "react"
import { Input } from "#components/ui/input"
import { cn } from "#lib/utils"

const strengthConfig = [
  {
    label: "Very weak",
    color: "bg-destructive",
    textColor: "text-destructive",
  },
  { label: "Weak", color: "bg-destructive", textColor: "text-destructive" },
  {
    label: "Fair",
    color: "bg-amber-500",
    textColor: "text-amber-700 dark:text-amber-500",
  },
  {
    label: "Strong",
    color: "bg-emerald-500",
    textColor: "text-emerald-700 dark:text-emerald-500",
  },
  {
    label: "Very strong",
    color: "bg-emerald-500",
    textColor: "text-emerald-700 dark:text-emerald-500",
  },
] as const

interface PasswordInputProps extends Omit<ComponentProps<"input">, "type"> {
  score?: number | null
  feedback?: { warning?: string; suggestions?: string[] }
  showStrengthMeter?: boolean
  error?: string
}

function PasswordInput({
  className,
  score,
  feedback,
  showStrengthMeter = false,
  error,
  value,
  onChange,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  const config =
    score !== null && score !== undefined ? strengthConfig[score] : null

  const StrengthIcon = useMemo(() => {
    if (score === null || score === undefined) {
      return null
    }
    if (score <= 1) {
      return ShieldAlert
    }
    if (score === 2) {
      return Shield
    }
    return ShieldCheck
  }, [score])

  const hasValue = typeof value === "string" ? value.length > 0 : false

  const ariaDescribedBy =
    cn(
      showStrengthMeter && hasValue && "password-strength",
      error && "password-error",
      feedback?.warning && "password-warning"
    ) || undefined

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Input
          aria-describedby={ariaDescribedBy}
          aria-invalid={error ? "true" : "false"}
          autoCapitalize="off"
          autoCorrect="off"
          className={cn(
            "pr-12 md:pr-10",
            error && "border-destructive",
            className
          )}
          spellCheck="false"
          type={visible ? "text" : "password"}
          {...props}
          onChange={onChange}
          value={value}
        />
        <button
          aria-label={visible ? "Hide password" : "Show password"}
          className={cn(
            "absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground md:size-8",
            "hover:text-foreground focus-visible:text-foreground",
            "focus-visible:outline-none focus-visible:ring-[length:var(--ring-width)] focus-visible:ring-ring/50",
            "disabled:pointer-events-none disabled:opacity-50"
          )}
          disabled={props.disabled}
          onClick={() => setVisible(!visible)}
          tabIndex={-1}
          type="button"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-5 md:size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-5 md:size-4" />
          )}
        </button>
      </div>

      {showStrengthMeter && hasValue && (
        <div className="space-y-1.5">
          <div
            aria-label="Password strength"
            aria-valuemax={4}
            aria-valuemin={0}
            aria-valuenow={score ?? 0}
            aria-valuetext={config?.label ?? "Checking..."}
            className="flex gap-1"
            role="progressbar"
          >
            {[0, 1, 2, 3].map((i) => (
              <div
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-all duration-200",
                  score !== null && score !== undefined && score > i
                    ? config?.color
                    : "bg-muted"
                )}
                key={i}
              />
            ))}
          </div>

          <div
            aria-atomic="true"
            aria-live="polite"
            className="flex items-center gap-1.5"
            id="password-strength"
          >
            {StrengthIcon && (
              <StrengthIcon
                aria-hidden="true"
                className={cn("size-4", config?.textColor)}
              />
            )}
            <span className={cn("text-sm", config?.textColor)}>
              {config?.label}
            </span>
          </div>
        </div>
      )}

      {feedback?.warning && (
        <p
          className="text-amber-600 text-sm dark:text-amber-500"
          id="password-warning"
        >
          {feedback.warning}
        </p>
      )}

      {feedback?.suggestions && feedback.suggestions.length > 0 && (
        <ul className="space-y-0.5 text-muted-foreground text-sm">
          {feedback.suggestions.map((suggestion) => (
            <li key={suggestion}>{suggestion}</li>
          ))}
        </ul>
      )}

      {error && (
        <p
          className="text-destructive text-sm"
          id="password-error"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  )
}

export { PasswordInput }
