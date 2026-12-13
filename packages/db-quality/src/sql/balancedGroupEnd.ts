/** The index of the `)` closing the `(` at `start`, or the last index when it never closes. */
export const balancedGroupEnd = (text: string, start: number): number => {
  let depth = 0
  for (let end = start; end < text.length; end += 1) {
    if (text[end] === '(') depth += 1
    if (text[end] === ')') depth -= 1
    if (depth === 0) return end
  }
  return text.length - 1
}
