import type { ExportsField } from '@/model/ExportsField.js'

/** The subpath entries of a manifest's `exports` map; undefined for any other form. */
export const manifestExports = (
  manifest: unknown,
): Record<string, unknown> | undefined => {
  if (typeof manifest !== 'object' || manifest === null) return undefined
  const { exports } = manifest as ExportsField
  if (typeof exports !== 'object' || exports === null) return undefined
  return Object.keys(exports).every((key) => key.startsWith('.'))
    ? (exports as Record<string, unknown>)
    : undefined
}
