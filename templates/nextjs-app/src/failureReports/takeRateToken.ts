import type { RateQuota } from './RateQuota'
import type { RateWindow } from './RateWindow'

/** Counts one hit on `key` in a fixed window, unless the window is full. */
export function takeRateToken(
  windows: Map<string, RateWindow>,
  key: string,
  { limit, windowMs }: RateQuota,
  now: number,
): boolean {
  const current = windows.get(key)
  if (current !== undefined && current.resetAt > now) {
    if (current.count >= limit) return false
    current.count += 1
    return true
  }
  // Ended windows go once the map is large, so many addresses cannot grow it.
  if (windows.size >= 10_000)
    for (const [ended, { resetAt }] of windows)
      if (resetAt <= now) windows.delete(ended)
  windows.set(key, { count: 1, resetAt: now + windowMs })
  return true
}
