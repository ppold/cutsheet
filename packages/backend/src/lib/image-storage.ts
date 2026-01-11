import type { R2Bucket, R2Object } from "@cloudflare/workers-types"

type ImageFormat = "webp" | "avif"

interface StorageEnv {
  R2: R2Bucket
}

export function getOriginalKey(namespace: string, id: string): string {
  return `${namespace}/${id}/original`
}

export function getVariantKey(
  namespace: string,
  id: string,
  variant: string,
  format: ImageFormat
): string {
  return `${namespace}/${id}/${variant}.${format}`
}

export async function storeImage(
  env: StorageEnv,
  key: string,
  data: ArrayBuffer,
  contentType: string
): Promise<void> {
  await env.R2.put(key, data, {
    httpMetadata: { contentType },
  })
}

export async function getImage(
  env: StorageEnv,
  key: string
): Promise<ArrayBuffer | null> {
  const object = await env.R2.get(key)
  if (!object) {
    return null
  }
  return object.arrayBuffer()
}

export async function deleteImagesByPrefix(
  env: StorageEnv,
  prefix: string
): Promise<void> {
  const listed = await env.R2.list({ prefix })

  if (listed.objects.length === 0) {
    return
  }

  await Promise.all(
    listed.objects.map((obj: R2Object) => env.R2.delete(obj.key))
  )
}

export async function deleteImageVariants(
  env: StorageEnv,
  prefix: string
): Promise<void> {
  const listed = await env.R2.list({ prefix })

  const variantObjects = listed.objects.filter(
    (obj: R2Object) => !obj.key.endsWith("/original")
  )

  if (variantObjects.length === 0) {
    return
  }

  await Promise.all(
    variantObjects.map((obj: R2Object) => env.R2.delete(obj.key))
  )
}
