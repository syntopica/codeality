/** The offset of a 1-based line and column in a text split on `\n`; a `\r` counts as a character of its line. */
export const sourceOffset = (
  lines: string[],
  line: number,
  column: number,
): number =>
  lines.slice(0, line - 1).reduce((sum, text) => sum + text.length + 1, 0) +
  column -
  1
