/** A parsed manifest with its `exports` field dropped; anything else as is. */
export const withoutExports = (manifest: unknown): unknown => {
  if (typeof manifest !== 'object' || manifest === null) return manifest
  const { exports: _exports, ...rest } = manifest as Record<string, unknown>
  return rest
}
