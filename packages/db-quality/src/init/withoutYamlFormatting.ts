/**
 * The YAML text with nothing a formatter or a checkout may change: line ends,
 * the width of an indentation step and the space after a list dash. Steps,
 * comments and nesting stay, so any edit of those still shows.
 */
export const withoutYamlFormatting = (text: string): string => {
  const columns: number[] = []
  const levelOf = (column: number): number => {
    while ((columns.at(-1) ?? -1) > column) columns.pop()
    if (columns.at(-1) !== column) columns.push(column)
    return columns.length
  }
  return text
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => {
      const content = line.trim()
      if (content === '') return ''
      const level = levelOf(line.length - line.trimStart().length)
      const item = /^-\s+/.exec(content)
      if (!item) return `${' '.repeat(level)}${content}`
      // The keys below a list item align with the text behind its dash.
      levelOf(line.length - line.trimStart().length + item[0].length)
      return `${' '.repeat(level)}- ${content.slice(item[0].length)}`
    })
    .join('\n')
}
