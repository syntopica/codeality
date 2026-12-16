/**
 * The reason a TOML or YAML line gives for itself: the `#` comment that ends
 * it, or the nearest comment above it in the same block. A blank line ends
 * the block, and so does one that opens or closes a list or a table, whose
 * comment is about something else. Null when there is none. `line` counts
 * from 1.
 */
export function hashCommentReason(text, line) {
  const lines = text.split('\n')
  const trailing = /\s#\s*(\S.*)$/.exec(lines[line - 1] ?? '')
  if (trailing) return trailing[1].trim()
  const reason = []
  for (let index = line - 2; index >= 0; index -= 1) {
    const current = lines[index].trim()
    if (current === '') break
    if (current.startsWith('#')) reason.unshift(current.replace(/^#+\s*/, ''))
    else if (reason.length || /[[\]{}:]$/.test(current)) break
  }
  return reason.filter(Boolean).join(' ') || null
}
