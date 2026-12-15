/** The 1-based line of a character offset in a text. */
export function lineAt(text, offset) {
  let line = 1
  for (let index = text.indexOf('\n'); index !== -1 && index < offset;) {
    line += 1
    index = text.indexOf('\n', index + 1)
  }
  return line
}
