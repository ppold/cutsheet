import { TypeID, typeid } from "typeid-js"
import { z } from "zod"

const TYPEID_REGEX = /^([a-z]+)_[0-9a-hjkmnp-tv-z]{26}$/

// Uses `extends string` for Drizzle compatibility
export type TypeId<T extends string> = string & { readonly __brand: T }

export function generateTypeId<T extends string>(prefix: T): TypeId<T> {
  return typeid(prefix).toString() as unknown as TypeId<T>
}

export function typeIdFromUUID<T extends string>(
  prefix: T,
  uuid: string
): TypeId<T> {
  return TypeID.fromUUID(prefix, uuid).toString() as unknown as TypeId<T>
}

export function typeIdToUUID(typeId: string): string {
  return TypeID.fromString(typeId).toUUID()
}

export function isValidTypeId<T extends string>(
  value: string,
  prefix: T
): value is TypeId<T> {
  try {
    TypeID.fromString(value, prefix)
    return true
  } catch {
    return false
  }
}

export function typeIdSchema<T extends string>(prefix: T) {
  return z
    .string()
    .superRefine((val, ctx) => {
      if (isValidTypeId(val, prefix)) {
        return
      }
      const match = TYPEID_REGEX.exec(val)
      const message =
        match && match[1] !== prefix
          ? `Expected '${prefix}_' prefix, got '${match[1]}_'`
          : `Invalid TypeID format, expected '${prefix}_' prefix`

      ctx.addIssue({ code: "custom", message })
    })
    .transform((val) => val as TypeId<T>)
}
