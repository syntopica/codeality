/**
 * A workflow's text with every `uses: <from>` line at `commit` and the release
 * in a trailing comment, where Dependabot and Renovate read it. An old version
 * comment is replaced, any other is kept after the new one.
 */
export function pinAction(text, { from, commit, version }) {
  const action = from.slice(0, from.lastIndexOf('@'))
  const uses =
    /^([^\S\n]*(?:-[^\S\n]*)?uses:[^\S\n]*)(['"]?)([^'"\s#]+)\2([^\S\r\n]*#[^\r\n]*)?/gm
  return text.replace(uses, (line, before, quote, ref, comment) => {
    if (ref !== from) return line
    const note = (comment ?? '')
      .replace(/^\s*#\s*/, '')
      .replace(/^v?\d+(?:\.\d+)*(?=\s|$)/, '')
      .trim()
    const label = note ? `${version} ${note}` : version
    return `${before}${quote}${action}@${commit}${quote} # ${label}`
  })
}
