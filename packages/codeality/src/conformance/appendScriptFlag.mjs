import { dropsFlags } from './dropsFlags.mjs'
import { shellSegments } from './shellSegments.mjs'

/**
 * `script` with `flag` added to the command that runs `tool`, or null when
 * only a person can tell which command that is. A script of one command gets
 * the flag at its end, whatever it runs; a chain needs exactly one command
 * that names the tool, outside a group. A command that would keep the flag to
 * itself gets none.
 */
export function appendScriptFlag(script, tool, flag) {
  const text = script.trim()
  const segments = shellSegments(text)
  if (segments.length === 1) {
    return dropsFlags(text) ? null : `${text} ${flag}`
  }
  const found = segments.filter(({ command }) => tool.test(command))
  if (found.length !== 1) return null
  const [{ command, start }] = found
  const end = start + command.length
  if (/[)}]$/.test(command) || dropsFlags(command)) return null
  return `${text.slice(0, end)} ${flag}${text.slice(end)}`
}
