import type { SqliteBinding } from '@/adapters/kysely/SqliteBinding.js'

// better-sqlite3 binds numbers, strings, bigints, bytes, null and undefined,
// and throws on anything else. The type has to be read here, from the value
// itself: a Date or bytes are a string by the time the statement is hashed.
/** The binding of a parameter that its JSON-safe form does not say; undefined when it does. */
export const sqliteBindingOf = (value: unknown): SqliteBinding | undefined => {
  if (typeof value === 'bigint') return { literal: value.toString() }
  if (ArrayBuffer.isView(value)) {
    const bytes = Buffer.from(value.buffer, value.byteOffset, value.byteLength)
    return { literal: `x'${bytes.toString('hex')}'` }
  }
  if (typeof value === 'boolean') return { refused: 'a boolean' }
  if (value instanceof Date) return { refused: 'a Date' }
  if (Array.isArray(value)) return { refused: 'an array' }
  if (typeof value === 'object' && value !== null)
    return { refused: 'an object' }
  return undefined
}
