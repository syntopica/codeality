import { isIP } from 'node:net'

import { browserFailureLimits } from './browserFailureLimits'
import { browserFailureWindows } from './browserFailureWindows'
import { takeRateToken } from './takeRateToken'

/**
 * Whether the sender may report once more. The address is the last entry of
 * `x-forwarded-for`, the one the proxy in front of the app adds; the entries
 * before it are whatever the client sent. With no proxy the client chooses it,
 * and only the limit for everyone holds.
 */
export function allowBrowserFailure(headers: Headers, now: number): boolean {
  const address =
    headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? ''
  const { perAddress, everyone } = browserFailureLimits
  return (
    takeRateToken(
      browserFailureWindows,
      `address:${isIP(address) === 0 ? 'unknown' : address}`,
      perAddress,
      now,
    ) && takeRateToken(browserFailureWindows, 'everyone', everyone, now)
  )
}
