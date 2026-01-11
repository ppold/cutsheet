type LogLevel = "debug" | "info" | "warn" | "error"

interface ClientLogger {
  debug: (message: string, ...args: unknown[]) => void
  info: (message: string, ...args: unknown[]) => void
  warn: (message: string, ...args: unknown[]) => void
  error: (message: string, ...args: unknown[]) => void
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

const MIN_LEVEL: LogLevel =
  import.meta.env.MODE === "production" ? "warn" : "debug"

function createLogger(category: string): ClientLogger {
  const prefix = `[${category}]`
  const minLevelNum = LOG_LEVELS[MIN_LEVEL]

  const log = (level: LogLevel, message: string, ...args: unknown[]) => {
    if (LOG_LEVELS[level] < minLevelNum) {
      return
    }
    const method = level === "debug" ? "log" : level
    console[method](prefix, message, ...args)
  }

  return {
    debug: (message, ...args) => log("debug", message, ...args),
    info: (message, ...args) => log("info", message, ...args),
    warn: (message, ...args) => log("warn", message, ...args),
    error: (message, ...args) => log("error", message, ...args),
  }
}

export const authLogger = createLogger("auth")
export const channelLogger = createLogger("channel")
export const speechLogger = createLogger("speech")
export const sidebarLogger = createLogger("sidebar")
