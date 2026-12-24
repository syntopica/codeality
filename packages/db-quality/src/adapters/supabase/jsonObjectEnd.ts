/** The index after the brace that closes the object opened at `start`, or undefined when the text ends first. Braces inside a JSON string do not count. */
export const jsonObjectEnd = (
  text: string,
  start: number,
): number | undefined => {
  const token = /"[^"\\]*(?:\\.[^"\\]*)*"|[{}]/gs
  token.lastIndex = start
  let depth = 0
  for (let match = token.exec(text); match; match = token.exec(text)) {
    if (match[0] === '{') depth += 1
    if (match[0] === '}') depth -= 1
    if (depth === 0) return token.lastIndex
  }
  return undefined
}
