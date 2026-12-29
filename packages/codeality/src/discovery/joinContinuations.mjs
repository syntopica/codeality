/**
 * The commands of a script with each line that ends in a backslash joined to
 * the next, and the 1-based line each one starts on.
 */
export function joinContinuations(text) {
  const joined = []
  let open = false
  for (const [index, raw] of text.split('\n').entries()) {
    const part = raw.trimEnd()
    const continues = part.endsWith('\\')
    const piece = continues ? part.slice(0, -1) : part
    if (open) joined.at(-1).text += ` ${piece.trimStart()}`
    else joined.push({ line: index + 1, text: piece })
    open = continues
  }
  return joined
}
