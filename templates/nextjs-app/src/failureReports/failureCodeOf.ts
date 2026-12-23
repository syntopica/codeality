/**
 * The first machine code (`ECONNREFUSED`, `ER_LOCK_DEADLOCK`) on the error or
 * its causes. Anything that does not look like a constant is ignored.
 */
export function failureCodeOf(error: unknown): string | undefined {
  let current = error
  for (let depth = 0; depth < 5 && current instanceof Error; depth += 1) {
    const code = 'code' in current ? current.code : undefined
    if (typeof code === 'string' && /^[A-Z][A-Z0-9_]{2,39}$/.test(code))
      return code
    current = current.cause
  }
  return undefined
}
