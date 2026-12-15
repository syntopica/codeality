/**
 * The text of the comments immediately before an offset - nothing but
 * whitespace between them and the node - joined in order, or null.
 */
export function commentAbove(text, comments, offset) {
  const found = []
  let position = offset
  for (let index = comments.length - 1; index >= 0; index -= 1) {
    const comment = comments[index]
    if (comment.end > position) continue
    if (text.slice(comment.end, position).trim() !== '') break
    found.unshift(
      comment.value
        .split('\n')
        .map((line) => line.replace(/^\s*\*?\s?/, '').trim())
        .filter(Boolean)
        .join(' '),
    )
    position = comment.start
  }
  return found.length ? found.join(' ') : null
}
