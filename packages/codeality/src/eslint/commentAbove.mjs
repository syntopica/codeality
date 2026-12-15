/**
 * The text of the comments immediately before an offset - nothing but
 * whitespace between them and the node - joined in order, or null. Only a
 * comment on its own line counts: a trailing one belongs to the code before
 * it. Lint and formatter pragmas (`eslint-disable-next-line`, `@ts-...`,
 * `prettier-ignore`) are skipped, since they say what to suppress, not why.
 */
export function commentAbove(text, comments, offset) {
  const found = []
  let position = offset
  for (let index = comments.length - 1; index >= 0; index -= 1) {
    const comment = comments[index]
    if (comment.end > position) continue
    if (text.slice(comment.end, position).trim() !== '') break
    const lineStart = text.lastIndexOf('\n', comment.start - 1) + 1
    if (text.slice(lineStart, comment.start).trim() !== '') break
    position = comment.start
    if (
      /^\s*(?:eslint[\s-]|@ts-|prettier-ignore|istanbul\s|c8\s|globals?\s)/.test(
        comment.value.replace(/^\*/, ''),
      )
    ) {
      continue
    }
    found.unshift(
      comment.value
        .split('\n')
        .map((line) => line.replace(/^\s*\*?\s?/, '').trim())
        .filter(Boolean)
        .join(' '),
    )
  }
  return found.length ? found.join(' ') : null
}
