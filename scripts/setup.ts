#!/usr/bin/env bun
import { randomBytes } from "node:crypto"
import { readdir, readFile, unlink, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { createInterface } from "node:readline"

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  ".output",
  ".turbo",
  ".cache",
  "playwright-report",
  "test-results",
])

const FILE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".json",
  ".yml",
  ".yaml",
  ".md",
  ".sh",
])

const TITLE_CASE_SPLIT = /[-_]/

function toTitleCase(str: string): string {
  return str
    .split(TITLE_CASE_SPLIT)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

function prompt(message: string, defaultValue: string): Promise<string> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  return new Promise((resolve) => {
    rl.question(`${message} [${defaultValue}]: `, (answer) => {
      rl.close()
      resolve(answer.trim() || defaultValue)
    })
  })
}

async function getFilesRecursively(dir: string): Promise<string[]> {
  const files: string[] = []
  const entries = await readdir(dir, { withFileTypes: true })

  for (const entry of entries) {
    const fullPath = join(dir, entry.name)

    if (entry.isDirectory()) {
      const includeDotDirs = new Set([".devcontainer", ".github"])
      const shouldInclude =
        !SKIP_DIRS.has(entry.name) &&
        (!entry.name.startsWith(".") || includeDotDirs.has(entry.name))
      if (shouldInclude) {
        files.push(...(await getFilesRecursively(fullPath)))
      }
    } else if (entry.isFile()) {
      const ext = entry.name.includes(".")
        ? `.${entry.name.split(".").pop()}`
        : ""
      if (FILE_EXTENSIONS.has(ext) || entry.name === "package.json") {
        files.push(fullPath)
      }
    }
  }

  return files
}

async function replaceInFile(
  filePath: string,
  replacements: Array<{ from: RegExp; to: string }>
): Promise<boolean> {
  try {
    let content = await readFile(filePath, "utf-8")
    let changed = false

    for (const { from, to } of replacements) {
      const newContent = content.replace(from, to)
      if (newContent !== content) {
        content = newContent
        changed = true
      }
    }

    if (changed) {
      await writeFile(filePath, content)
      return true
    }
    return false
  } catch {
    return false
  }
}

async function setup() {
  console.log("\n🚀 Project Setup Wizard\n")
  console.log("This wizard will customize the template for your project.\n")

  const orgName = await prompt("npm scope (without @)", "acme")
  const projectName = await prompt("Project name", "myapp")
  const displayName = await prompt(
    "Display name (shown in UI)",
    toTitleCase(projectName)
  )
  const generateSecretsAnswer = await prompt(
    "Generate .env with secrets? (y/n)",
    "y"
  )
  const generateSecrets = generateSecretsAnswer.toLowerCase() === "y"

  const rootDir = process.cwd()
  const files = await getFilesRecursively(rootDir)

  const replacements: Array<{ from: RegExp; to: string }> = []

  if (orgName !== "acme") {
    replacements.push({ from: /@acme\//g, to: `@${orgName}/` })
  }

  replacements.push(
    { from: /\{"Cutsheet"\}/g, to: `{"${displayName}"}` },
    { from: /Cutsheet/g, to: displayName },
    { from: /cutsheet/g, to: projectName }
  )

  if (replacements.length > 0) {
    for (const file of files) {
      await replaceInFile(file, replacements)
    }
  }

  const pkgPath = join(rootDir, "package.json")
  const pkgContent = await readFile(pkgPath, "utf-8").catch(() => null)
  if (pkgContent) {
    const pkg = JSON.parse(pkgContent)
    if (pkg.name !== projectName) {
      pkg.name = projectName
      await writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)
    }
  }

  if (generateSecrets) {
    const envContent = `ALCHEMY_PASSWORD=${randomBytes(32).toString("base64")}
BETTER_AUTH_SECRET=${randomBytes(32).toString("base64")}
ANTHROPIC_API_KEY=your-key-here
PROJECT_NAME=${projectName}
`
    await writeFile(join(rootDir, ".env"), envContent)
  }

  // Delete lockfile so it regenerates with correct package names
  const lockfilePath = join(rootDir, "bun.lock")
  try {
    await unlink(lockfilePath)
  } catch {
    // File may not exist, ignore
  }

  console.log("\n✨ Setup complete!")
}

setup().catch((err) => {
  console.error("Setup failed:", err)
  process.exit(1)
})
