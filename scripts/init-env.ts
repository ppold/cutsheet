#!/usr/bin/env bun
import { randomBytes } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const rootDir = join(import.meta.dir, "..")
const envPath = join(rootDir, ".env")
const examplePath = join(rootDir, ".env.example")

if (existsSync(envPath)) {
  console.log(
    "⚠️  .env already exists. Delete it first if you want to regenerate."
  )
  process.exit(1)
}

if (!existsSync(examplePath)) {
  console.log("❌ .env.example not found")
  process.exit(1)
}

let content = readFileSync(examplePath, "utf-8")

content = content.replace(
  /^ALCHEMY_PASSWORD=$/m,
  `ALCHEMY_PASSWORD=${randomBytes(32).toString("base64")}`
)
content = content.replace(
  /^BETTER_AUTH_SECRET=$/m,
  `BETTER_AUTH_SECRET=${randomBytes(32).toString("base64")}`
)

writeFileSync(envPath, content)
console.log("✓ Created .env with generated secrets")
console.log("  → Add your ANTHROPIC_API_KEY to complete setup")
