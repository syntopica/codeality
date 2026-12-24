import { IMPORT_CONDITIONS } from '@/model/IMPORT_CONDITIONS.js'

/** The file an `exports` entry names for an ES import in node; nested conditions are followed. */
export const exportTarget = (entry: unknown): string | undefined => {
  if (typeof entry === 'string') return entry
  if (typeof entry !== 'object' || entry === null) return undefined
  const values = Array.isArray(entry)
    ? (entry as unknown[])
    : Object.entries(entry)
        .filter(([condition]) => IMPORT_CONDITIONS.includes(condition))
        .map(([, value]: [string, unknown]) => value)
  for (const value of values) {
    const target = exportTarget(value)
    if (target !== undefined) return target
  }
  return undefined
}
