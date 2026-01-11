import { defineConfig } from "drizzle-kit"
import { DATABASE_URL } from "./db.config"

export default defineConfig({
  schema: "./src/**/*.table.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: DATABASE_URL,
  },
})
