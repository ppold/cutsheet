import { z } from "zod"

export const authErrors = {
  UNAUTHORIZED: {
    message: "Authentication required",
  },
}

export const notFoundErrors = {
  NOT_FOUND: {
    message: "Resource not found",
    data: z.object({ resource: z.string(), id: z.string().optional() }),
  },
}
