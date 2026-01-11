import { type TypeId, typeIdFromUUID, typeIdToUUID } from "@cutsheet/core/typeid"
import { customType, timestamp } from "drizzle-orm/pg-core"

export function typeIdColumn<T extends string>(prefix: T, columnName: string) {
  return customType<{
    data: TypeId<T>
    driverData: string
  }>({
    dataType() {
      return "uuid"
    },
    fromDriver(value: string): TypeId<T> {
      return typeIdFromUUID(prefix, value)
    },
    toDriver(value: TypeId<T>): string {
      return typeIdToUUID(value)
    },
  })(columnName)
}

export const timestamps = {
  createdAt: timestamp("created_at", {
    withTimezone: true,
    mode: "date",
    precision: 3,
  })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", {
    withTimezone: true,
    mode: "date",
    precision: 3,
  })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
}

export const softDelete = {
  deletedAt: timestamp("deleted_at", {
    withTimezone: true,
    mode: "date",
    precision: 3,
  }),
}
