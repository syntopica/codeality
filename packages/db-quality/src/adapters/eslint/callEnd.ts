/** Where the call arguments that start at `from` end; `from` itself when none start there. */
export const callEnd = (source: string, from: number): number => {
  const opening = /^\s*\(/.exec(source.slice(from))
  if (!opening) return from
  let depth = 1
  let end = from + opening[0].length
  while (end < source.length && depth > 0) {
    if (source[end] === '(') depth += 1
    if (source[end] === ')') depth -= 1
    end += 1
  }
  return end
}
