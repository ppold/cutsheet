import type { ChangeEvent, ReactNode } from "react"
import { z } from "zod"
import { Input } from "#components/ui/input"
import { Label } from "#components/ui/label"
import { PasswordInput } from "#components/ui/password-input"
import { cn } from "#lib/utils"

const fieldSchemas = {
  email: z.email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  currentPassword: z.string().min(1, "Password is required"),
  name: z.string().min(1, "Name is required"),
} as const

function validate(schema: z.ZodType<string>, value: string) {
  const result = schema.safeParse(value)
  return result.success ? undefined : result.error.issues[0]?.message
}

function createFieldValidator(schema: z.ZodType<string>) {
  return {
    onChange: ({
      value,
      fieldApi,
    }: {
      value: string
      fieldApi: { state: { meta: { isBlurred: boolean } } }
    }) => (fieldApi.state.meta.isBlurred ? validate(schema, value) : undefined),
    onBlur: ({ value }: { value: string }) => validate(schema, value),
    onSubmit: ({ value }: { value: string }) => validate(schema, value),
  }
}

export const fieldValidators = {
  email: createFieldValidator(fieldSchemas.email),
  password: createFieldValidator(fieldSchemas.password),
  currentPassword: createFieldValidator(fieldSchemas.currentPassword),
  name: createFieldValidator(fieldSchemas.name),
} as const

interface FieldLike {
  name: string
  state: {
    value: string
    meta: {
      errors: unknown[]
      errorMap: { onSubmit?: unknown }
      isBlurred: boolean
    }
  }
  handleBlur: () => void
  handleChange: (value: string) => void
}

interface FormFieldProps {
  field: FieldLike
  label: string
  type?: "text" | "email" | "password"
  placeholder?: string
  autoFocus?: boolean
  disabled?: boolean
  labelExtra?: ReactNode
}

export function FormField({
  field,
  label,
  type = "text",
  placeholder,
  autoFocus,
  disabled,
  labelExtra,
}: FormFieldProps) {
  const showError =
    field.state.meta.isBlurred ||
    field.state.meta.errorMap.onSubmit !== undefined
  const errorMessage = field.state.meta.errors[0] as string | undefined
  const hasError = showError && errorMessage

  const autoCompleteValue = (() => {
    if (type === "email") {
      return "email"
    }
    if (type === "password") {
      return field.name === "currentPassword"
        ? "current-password"
        : "new-password"
    }
    if (field.name === "name") {
      return "name"
    }
    return undefined
  })()

  const inputProps = {
    autoComplete: autoCompleteValue,
    autoFocus,
    disabled,
    id: field.name,
    name: field.name,
    onBlur: field.handleBlur,
    onChange: (e: ChangeEvent<HTMLInputElement>) =>
      field.handleChange(e.target.value),
    placeholder,
    value: field.state.value,
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={field.name}>{label}</Label>
        {labelExtra}
      </div>
      {type === "password" ? (
        <PasswordInput {...inputProps} />
      ) : (
        <Input {...inputProps} type={type} />
      )}
      <div
        aria-live="polite"
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-normal ease-out",
          hasError ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <p className="overflow-hidden pt-1 text-destructive text-xs">
          {errorMessage}
        </p>
      </div>
    </div>
  )
}
