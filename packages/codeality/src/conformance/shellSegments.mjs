/**
 * The commands of a one-line script, split at its control operators, each with
 * the offset it starts at. Quoted and escaped text splits nothing.
 */
export function shellSegments(text) {
  // Quoted text is matched first, so an operator inside it splits nothing.
  const operators = [
    ...text.matchAll(
      /\\[\s\S]|"(?:\\.|[^"\\])*"|'[^']*'|(&&|\|\||[;|\n]|(?<!>)&(?!>))/g,
    ),
  ].filter((match) => match[1])
  const starts = [0, ...operators.map((op) => op.index + op[0].length)]
  const ends = [...operators.map((op) => op.index), text.length]
  return starts.map((start, index) => ({
    start,
    command: text.slice(start, ends[index]).trimEnd(),
  }))
}
