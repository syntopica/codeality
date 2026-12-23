import { failureIntervalMs } from './failureIntervalMs'
import { reportedFailures } from './reportedFailures'

/** True when the same failure was already reported within the interval. */
export function isRepeatedFailure(key: string, now: Date): boolean {
  const last = reportedFailures.get(key)
  if (last !== undefined && now.getTime() - last < failureIntervalMs)
    return true
  reportedFailures.set(key, now.getTime())
  return false
}
