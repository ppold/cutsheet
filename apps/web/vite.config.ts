import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import alchemy from "alchemy/cloudflare/tanstack-start"
import { visualizer } from "rollup-plugin-visualizer"
import { defineConfig, type Plugin, type PluginOption } from "vite"
import { VitePWA } from "vite-plugin-pwa"

const SSR_STUBS: Record<string, string> = {
  streamdown: "src/lib/streamdown-stub.tsx",
  sonner: "src/lib/sonner-stub.tsx",
}

function ssrStubPlugin(): Plugin {
  return {
    name: "ssr-stub",
    enforce: "pre",
    resolveId(id, _importer, options) {
      if (options.ssr && SSR_STUBS[id]) {
        return path.resolve(__dirname, SSR_STUBS[id])
      }
    },
  }
}

export default defineConfig({
  plugins: [
    ssrStubPlugin(),
    tailwindcss(),
    alchemy() as PluginOption,
    tanstackStart(),
    viteReact(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.png", "favicon.svg"],
      devOptions: {
        enabled: true,
      },
      manifest: {
        name: "Cutsheet",
        short_name: "Cutsheet",
        description: "AI chat assistant",
        start_url: "/",
        scope: "/",
        theme_color: "#c4003a",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "portrait-primary",
        icons: [
          {
            src: "logo192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "logo512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "logo512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
    visualizer({ gzipSize: true, brotliSize: true }) as PluginOption,
  ],

  build: {
    cssMinify: false, // Tailwind v4 handles CSS optimization
    rollupOptions: {
      onLog(level, log, handler) {
        // Suppress known rolldown-vite ecosystem warnings
        if (log.message?.includes("optimizeDeps.esbuildOptions")) {
          return
        }
        handler(level, log)
      },
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/ai/") ||
            id.includes("node_modules/@ai-sdk/")
          ) {
            return "ai-sdk"
          }
          if (
            id.includes("node_modules/react") ||
            id.includes("node_modules/@tanstack/") ||
            id.includes("node_modules/@radix-ui/")
          ) {
            return "vendor"
          }
        },
      },
    },
  },
})
