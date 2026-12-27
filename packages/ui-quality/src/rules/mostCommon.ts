/** The value that appears most often, the smallest of those that tie; undefined for an empty list. */
export const mostCommon = (values: number[]): number | undefined => {
  const counts = new Map<number, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].toSorted(
    ([a, times], [b, others]) => others - times || a - b,
  )[0]?.[0]
}
