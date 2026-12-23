import type { BrowserFailure } from './BrowserFailure'

/** The report as an Error with a Node-style stack, which reportFailure reads. */
export function errorOfBrowserFailure({ type, frames }: BrowserFailure): Error {
  const error = new Error()
  error.name = type
  error.stack = [
    type,
    ...frames.map(
      ({ file, line, column }) =>
        `    at ${file}:${String(line)}:${String(column)}`,
    ),
  ].join('\n')
  return error
}
