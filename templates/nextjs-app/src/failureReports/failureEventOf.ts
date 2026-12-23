import { failureCodeOf } from './failureCodeOf'
import type { FailureReport } from './FailureReport'
import { parseStackFrames } from './parseStackFrames'

/**
 * The whole event that leaves the server, built field by field: error type,
 * machine code, stack, operation, route template and release. The error
 * message is left out because it can carry SQL, names or amounts.
 */
export function failureEventOf(
  { error, surface, operation, route }: FailureReport,
  release: string | undefined,
  now: Date,
) {
  const name = error instanceof Error ? error.name : 'NonError'
  const code = failureCodeOf(error)
  return {
    event_id: crypto.randomUUID().replaceAll('-', ''),
    timestamp: now.toISOString(),
    platform: surface === 'browser' ? 'javascript' : 'node',
    level: 'error',
    environment: 'production',
    release,
    transaction: route ?? operation,
    tags: { surface, operation, route, code },
    exception: {
      values: [
        {
          type: /^[a-z][a-z0-9]{0,59}$/i.test(name) ? name : 'Error',
          value: code ?? operation,
          ...(error instanceof Error
            ? { stacktrace: { frames: parseStackFrames(error) } }
            : {}),
        },
      ],
    },
  }
}
