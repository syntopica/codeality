/**
 * The CHANGELOG section of one version as GitHub Release notes, or null when it
 * has none. A Release turns every line break into a `<br>`, so a wrapped line
 * is joined to the one it continues; a blank line, a list item, a heading, a
 * quote, a table row and a code block keep their own lines.
 */
export function releaseNotes(changelog, version) {
  const lines = changelog.split('\n')
  const start = lines.indexOf(`## ${version}`)
  if (start === -1) return null
  const notes = []
  let fence = null
  for (const line of lines.slice(start + 1)) {
    if (!fence && line.startsWith('## ')) break
    const text = line.trim()
    const mark = /^(?:```|~~~)/.exec(text)?.[0]
    const continues =
      !fence &&
      !mark &&
      text !== '' &&
      !/^(?:[-*+] |\d+\. |#+ |>|\|)/.test(text) &&
      !/^(?:\s*(?:```|~~~|#+ |\|).*)?$/.test(notes.at(-1) ?? '')
    if (continues) notes.push(`${notes.pop()} ${text}`)
    else notes.push(line)
    if (mark && (!fence || fence === mark)) fence = fence ? null : mark
  }
  return notes.join('\n').trim()
}
