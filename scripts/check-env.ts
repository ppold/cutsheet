#!/usr/bin/env bun
import { existsSync } from "node:fs"
import { join } from "node:path"

const rootDir = join(import.meta.dir, "..")
const envPath = join(rootDir, ".env")
const examplePath = join(rootDir, ".env.example")

const isCI = process.env.CI === "true"
const skipCheck = process.env.SKIP_ENV_CHECK === "1"

if (!(isCI || skipCheck || existsSync(envPath)) && existsSync(examplePath)) {
  console.log("\n📋 No .env file found. Run one of:")
  console.log(
    "   • bun run env:init  — Quick setup (generates secrets, you add API key)"
  )
  console.log(
    "   • bun run setup     — Full wizard (for new projects from template)\n"
  )
}
