import { resolve } from "node:path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  test: {
    name: "web",
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
  resolve: {
    alias: {
      "#components": resolve(import.meta.dirname, "src/components"),
      "#hooks": resolve(import.meta.dirname, "src/hooks"),
      "#lib": resolve(import.meta.dirname, "src/lib"),
      "#routes": resolve(import.meta.dirname, "src/routes"),
      "cloudflare:workers": resolve(
        import.meta.dirname,
        "test/mocks/cloudflare-workers.ts"
      ),
    },
  },
})
