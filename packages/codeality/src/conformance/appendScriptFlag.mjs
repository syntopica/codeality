import { dropsFlags } from './dropsFlags.mjs'

/**
 * `script` with `flag` added to the command that runs `tool`, or null when
 * only a person can tell which command that is. A script of one command gets
 * the flag at its end, whatever it runs; a chain needs exactly one command
 * that names the tool, outside a group. A command that would keep the flag to
 * itself gets none.
 */
export function appendScriptFlag(script, tool, flag) {
  const text = script.trim()
  // Quoted text is matched first, so an operator inside it splits nothing.
  const operators = [
    ...text.matchAll(
      /"(?:\\.|[^"\\])*"|'[^']*'|(&&|\|\||[;|\n]|(?<!>)&(?!>))/g,
    ),
  ].filter((match) => match[1])
  if (!operators.length) return dropsFlags(text) ? null : `${text} ${flag}`
  const starts = [0, ...operators.map((op) => op.index + op[0].length)]
  const ends = [...operators.map((op) => op.index), text.length]
  const found = starts
    .map((start, index) => text.slice(start, ends[index]).trimEnd())
    .map((command, index) => ({ command, end: starts[index] + command.length }))
    .filter(({ command }) => tool.test(command))
  if (found.length !== 1) return null
  const [{ command, end }] = found
  if (/[)}]$/.test(command) || dropsFlags(command)) return null
  return `${text.slice(0, end)} ${flag}${text.slice(end)}`
}
