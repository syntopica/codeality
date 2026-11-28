import type { Observation } from '@/model/Observation.js'
import type { TestDuration } from '@/model/TestDuration.js'

/**
 * The slowest individual tests. A file's total hides the one test that is
 * the whole cost, such as a real wait or an unmocked network call.
 */
export const slowestTests = (
  durations: TestDuration[],
  count: number,
): Observation[] => {
  if (durations.length === 0) return []
  const total = durations.reduce((sum, d) => sum + d.seconds, 0)
  const shown = durations.slice(0, count)
  const shownTotal = shown.reduce((sum, d) => sum + d.seconds, 0)
  return [
    {
      name: 'slowest-tests',
      message: `the ${String(shown.length)} slowest of ${String(durations.length)} tests took ${shownTotal.toFixed(1)} s of ${total.toFixed(1)} s:`,
      evidence: shown.map((d) => `${d.seconds.toFixed(2)} s ${d.name}`),
    },
  ]
}
