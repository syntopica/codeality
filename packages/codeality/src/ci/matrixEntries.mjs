/** The maps of a matrix `include` or `exclude` list. */
export function matrixEntries(list) {
  return (Array.isArray(list) ? list : []).filter(
    (entry) => entry && typeof entry === 'object',
  )
}
