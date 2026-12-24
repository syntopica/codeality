/** Whether a parsed config value is a table: not null, not a list. */
export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
