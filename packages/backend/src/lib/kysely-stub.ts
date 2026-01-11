/**
 * Stub for kysely library.
 *
 * better-auth includes kysely for its memoryAdapter, but we use drizzleAdapter.
 * Stubbing removes ~211KB gzipped from the bundle. The stub is never called
 * at runtime since we configure drizzleAdapter in auth.ts.
 */

const notImplemented = () => {
  throw new Error("kysely stub: should never be called")
}

export class Kysely {
  constructor() {
    notImplemented()
  }
}

export class SqliteDialect {
  constructor() {
    notImplemented()
  }
}

export class MysqlDialect {
  constructor() {
    notImplemented()
  }
}

export class PostgresDialect {
  constructor() {
    notImplemented()
  }
}

export class MssqlDialect {
  constructor() {
    notImplemented()
  }
}

export class CompiledQuery {
  constructor() {
    notImplemented()
  }
}

export class DefaultQueryCompiler {
  constructor() {
    notImplemented()
  }
}

export const DEFAULT_MIGRATION_TABLE = "kysely_migration"
export const DEFAULT_MIGRATION_LOCK_TABLE = "kysely_migration_lock"

export function sql() {
  notImplemented()
}

export default {
  Kysely,
  SqliteDialect,
  MysqlDialect,
  PostgresDialect,
  MssqlDialect,
  CompiledQuery,
  DefaultQueryCompiler,
  DEFAULT_MIGRATION_TABLE,
  DEFAULT_MIGRATION_LOCK_TABLE,
  sql,
}
