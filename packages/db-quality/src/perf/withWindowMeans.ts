import { carriedWindowMean } from '@/perf/carriedWindowMean.js'
import type { PerfSnapshot } from '@/perf/PerfSnapshot.js'
import { windowStatements } from '@/perf/windowStatements.js'

/** Records on each statement of `current` the mean of its window since `previous`, where the counters continued. Without a call since then the earlier window mean stays. */
export const withWindowMeans = (
  previous: PerfSnapshot,
  current: PerfSnapshot,
): PerfSnapshot => {
  const windows = windowStatements(previous, current)
  return {
    ...current,
    statements: current.statements.map((statement, index) => {
      const window = windows[index]
      if (!window || window.previousMeanMs === null) return statement
      return window.calls === 0
        ? { ...statement, ...carriedWindowMean(previous, statement) }
        : { ...statement, windowMeanMs: window.meanMs }
    }),
  }
}
