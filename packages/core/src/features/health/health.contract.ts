import { oc } from "@orpc/contract"
import { z } from "zod"

const HealthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  timestamp: z.number(),
  db: z.enum(["ok", "error"]).optional(),
})

export const healthContract = {
  check: oc
    .route({ method: "GET", path: "/health" })
    .output(HealthResponseSchema),
}
