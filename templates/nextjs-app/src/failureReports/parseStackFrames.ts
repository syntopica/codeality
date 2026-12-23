import { projectPathOf } from './projectPathOf'
import type { StackFrame } from './StackFrame'

/**
 * Sentry frames, oldest call first. The stack repeats the error message, and a
 * message may hold lines that look like frames, so the message is cut out and
 * only the closing run of frame lines is read.
 */
export function parseStackFrames(error: Error): StackFrame[] {
  const stack = error.stack ?? ''
  const at = error.message ? stack.indexOf(error.message) : -1
  const lines = (at === -1 ? stack : stack.slice(at + error.message.length))
    .trimEnd()
    .split('\n')
  const frames: StackFrame[] = []
  for (const line of lines.toReversed()) {
    if (!/^\s+at /.test(line)) break
    const [, name, file, row, column] =
      /^\s+at (?:(.*?) \()?(.*?):(\d+):(\d+)\)?$/.exec(line) ?? []
    if (file === undefined) continue
    frames.push({
      function: name ?? '?',
      filename: projectPathOf(file),
      lineno: Number(row),
      colno: Number(column),
    })
  }
  return frames
}
