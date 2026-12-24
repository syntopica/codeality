/**
 * A function that takes the lines of a Markdown text in order and tells
 * whether each one belongs to a fenced code block, where `#` starts a comment
 * and not a heading.
 */
export function trackCodeFences() {
  let open = null
  return (line) => {
    const mark = /^(?:`{3,}|~{3,})/.exec(line.trim())?.[0]
    if (open === null) {
      if (mark) open = mark
      return mark !== undefined
    }
    if (mark?.startsWith(open) && mark === line.trim()) open = null
    return true
  }
}
