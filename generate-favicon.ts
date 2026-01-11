#!/usr/bin/env bun
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { chromium } from "playwright"

const svgPath = join(import.meta.dirname, "apps/web/public/favicon.svg")
const outputDir = join(import.meta.dirname, "apps/web/public")

const sizes = [
  { name: "logo192.png", size: 192 },
  { name: "logo512.png", size: 512 },
  { name: "apple-touch-icon.png", size: 180 },
]

const svg = readFileSync(svgPath, "utf-8")

const browser = await chromium.launch()
const page = await browser.newPage()

for (const { name, size } of sizes) {
  const scaledSvg = svg.replace(
    'viewBox="0 0 32 32"',
    `viewBox="0 0 32 32" width="${size}" height="${size}"`
  )

  await page.setContent(`
		<!DOCTYPE html>
		<html>
		<body style="margin: 0; padding: 0;">
			${scaledSvg}
		</body>
		</html>
	`)

  await page.setViewportSize({ width: size, height: size })

  const outputPath = join(outputDir, name)
  await page.screenshot({ path: outputPath, omitBackground: false })

  console.log(`✓ Generated ${name} (${size}x${size})`)
}

await browser.close()
console.log("\n✓ All favicons generated!")
