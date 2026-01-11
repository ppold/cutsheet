export type { Logger } from "@logtape/logtape"

import {
  configure,
  getLogger as getLogTapeLogger,
  type Logger,
  type LogLevel,
  type LogRecord,
} from "@logtape/logtape"

let isConfigured = false

function jsonConsoleSink(record: LogRecord): void {
  const output = {
    level: record.level,
    time: record.timestamp,
    category: record.category.join("."),
    msg: record.message
      .map((part) => (typeof part === "string" ? part : JSON.stringify(part)))
      .join(""),
    ...record.properties,
  }
  console.log(JSON.stringify(output))
}

export async function configureLogger(level: LogLevel = "info"): Promise<void> {
  if (isConfigured) {
    return
  }
  isConfigured = true

  await configure({
    sinks: {
      console: jsonConsoleSink,
    },
    loggers: [
      {
        category: ["logtape", "meta"],
        lowestLevel: "warning",
        sinks: ["console"],
      },
      {
        category: [],
        lowestLevel: level,
        sinks: ["console"],
      },
    ],
  })
}

export function getLogger(category: string | string[]): Logger {
  const cats = Array.isArray(category) ? category : [category]
  return getLogTapeLogger(cats)
}
