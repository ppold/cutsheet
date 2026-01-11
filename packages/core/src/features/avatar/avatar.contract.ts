import { oc } from "@orpc/contract"
import { z } from "zod"
import { authErrors } from "../../shared/api.schema"
import {
  AvatarInfoSchema,
  AvatarServeInputSchema,
  AvatarUploadResponseSchema,
} from "./avatar.schema"

export const avatarContract = {
  get: oc
    .route({ method: "GET", path: "/avatar" })
    .output(AvatarInfoSchema)
    .errors({ ...authErrors }),

  upload: oc
    .route({ method: "POST", path: "/avatar" })
    .input(z.object({ file: z.instanceof(File) }))
    .output(AvatarUploadResponseSchema)
    .errors({
      ...authErrors,
      VALIDATION_ERROR: {
        status: 400,
        data: z.object({
          code: z.string(),
          message: z.string(),
        }),
      },
      RATE_LIMITED: {
        status: 429,
        data: z.object({ retryAfter: z.number() }),
      },
    }),

  remove: oc
    .route({ method: "DELETE", path: "/avatar", successStatus: 204 })
    .output(z.void())
    .errors({ ...authErrors }),

  serve: oc
    .route({ method: "GET", path: "/avatar/{userId}/{hash}/{variant}" })
    .input(AvatarServeInputSchema)
    .output(z.instanceof(Blob))
    .errors({
      NOT_FOUND: { status: 404, data: z.object({ message: z.string() }) },
    }),
}
