const DB_USER = "postgres"
const DB_PASSWORD = "postgres"
const DB_NAME = process.env.DB_NAME || "cutsheet"
const DB_PORT = 5432

const isDevcontainer = Boolean(process.env.REMOTE_CONTAINERS)

const getDbHost = () => (isDevcontainer ? "postgres" : "localhost")

export const DATABASE_URL =
  process.env.DATABASE_URL ??
  `postgres://${DB_USER}:${DB_PASSWORD}@${getDbHost()}:${DB_PORT}/${DB_NAME}`
