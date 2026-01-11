interface NotFoundError {
  NOT_FOUND: (opts: { data: { resource: string; id?: string } }) => Error
}

export async function requireFound<T>(
  value: Promise<T | undefined | null> | T | undefined | null,
  errors: NotFoundError,
  resource: string,
  id?: string
): Promise<T> {
  const resolved = await value
  if (resolved === undefined || resolved === null) {
    throw errors.NOT_FOUND({ data: { resource, id } })
  }
  return resolved
}
