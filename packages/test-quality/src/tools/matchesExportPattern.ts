/** Whether an `exports` pattern such as `./icons/*` covers a subpath. */
export const matchesExportPattern = (
  subpath: string,
  pattern: string,
): boolean => {
  const [prefix = '', suffix] = pattern.split('*')
  return (
    suffix !== undefined &&
    subpath.startsWith(prefix) &&
    subpath.endsWith(suffix)
  )
}
