import type { FileRouteTypes } from "../../src/routeTree.gen"

export type RoutePath = FileRouteTypes["to"]

type ExtractParams<T extends string> =
  T extends `${string}$${infer Param}/${infer Rest}`
    ? { [K in Param | keyof ExtractParams<Rest>]: string }
    : T extends `${string}$${infer Param}`
      ? { [K in Param]: string }
      : Record<string, never>

type HasParams<T extends string> = T extends `${string}$${string}`
  ? true
  : false

export type BuildUrlOptions<T extends RoutePath> =
  HasParams<T> extends true
    ? { to: T; params: ExtractParams<T> }
    : { to: T; params?: never }

export function buildUrl<T extends RoutePath>(
  opts: BuildUrlOptions<T>
): string {
  let path: string = opts.to
  if (opts.params) {
    for (const [key, value] of Object.entries(opts.params)) {
      path = path.replace(`$${key}`, value)
    }
  }
  return path
}
