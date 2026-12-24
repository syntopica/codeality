import type { PerfSnapshot } from '@/perf/PerfSnapshot.js'
import type { StatementStat } from '@/perf/StatementStat.js'

/** The window mean the previous snapshot recorded for a statement; empty when it recorded none. */
export const carriedWindowMean = (
  previous: PerfSnapshot,
  { role, queryId }: StatementStat,
): Pick<StatementStat, 'windowMeanMs'> => {
  const windowMeanMs = previous.statements.find(
    (candidate) => candidate.role === role && candidate.queryId === queryId,
  )?.windowMeanMs
  return windowMeanMs === undefined ? {} : { windowMeanMs }
}
