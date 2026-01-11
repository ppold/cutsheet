import type { WorkerEnv } from "../env"

export interface TransformOptions {
  width: number
  height: number
  fit: "cover" | "contain" | "scale-down"
  gravity: "auto" | "center" | "face"
}

export interface OutputOptions {
  format: "image/webp" | "image/avif"
  quality: number
}

export interface ImagesService {
  transform(
    input: ArrayBuffer,
    transformOpts: TransformOptions,
    outputOpts: OutputOptions
  ): Promise<ArrayBuffer>
}

type ImagesInput = ReadableStream<Uint8Array>

export function createImagesService(
  env: Pick<WorkerEnv, "IMAGES">
): ImagesService {
  return {
    async transform(input, transformOpts, outputOpts) {
      const result = await env.IMAGES.input(input as unknown as ImagesInput)
        .transform({
          ...transformOpts,
          metadata: "none",
        } as Parameters<ReturnType<typeof env.IMAGES.input>["transform"]>[0])
        .output({ format: outputOpts.format, quality: outputOpts.quality })

      return result.response().arrayBuffer()
    },
  }
}

export function createMockImagesService(): ImagesService {
  return {
    transform(input, _transformOpts, _outputOpts) {
      return Promise.resolve(input)
    },
  }
}
