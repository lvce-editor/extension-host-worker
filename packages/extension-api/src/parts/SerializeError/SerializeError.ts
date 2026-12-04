export interface SerializedError {
  readonly code?: unknown
  readonly codeFrame?: unknown
  readonly constructor: {
    readonly name: string
  }
  readonly message?: unknown
  readonly name?: unknown
  readonly stack?: unknown
}

const getConstructorName = (error: Record<string, unknown>): string => {
  const constructor = error.constructor as { readonly name?: string } | undefined
  return constructor?.name || 'Error'
}

export const serializeError = (error: unknown): SerializedError | unknown => {
  if (!error || (typeof error !== 'object' && typeof error !== 'function')) {
    return error
  }
  const value = error as Record<string, unknown>
  return {
    code: value.code,
    codeFrame: value.codeFrame,
    constructor: {
      name: getConstructorName(value),
    },
    message: value.message,
    name: value.name,
    stack: value.stack,
  }
}
