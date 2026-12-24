import { ConfigError } from '@syntopica/gate-kit/ConfigError'
import { describe, expect, it } from 'vitest'

import { PERF_DEFAULTS } from '@/config/PERF_DEFAULTS.js'
import { readStatementStats } from '@/perf/readStatementStats.js'
import type { PsqlSession } from '@/postgres/PsqlSessionType.js'

const sessionWith = (rows: unknown[]): PsqlSession => ({
  rows: () => rows,
  explain: () => '',
})
const row = (role: string, queryId: string | null): unknown => ({
  role,
  query_id: queryId,
  text: queryId === null ? null : 'select 1',
  calls: 10,
  total_ms: 100,
  rows: 10,
  shared_blks_read: 0,
  temp_blks_written: 0,
})

describe('readStatementStats', () => {
  it('fails when the server hides statements, and names the grant and the roles', () => {
    const session = sessionWith([
      row('postgres', '1'),
      row('service_role', null),
      row('service_role', null),
    ])
    const read = (): unknown => readStatementStats(session, PERF_DEFAULTS)
    expect(read).toThrow(ConfigError)
    expect(read).toThrow(
      /statements of service_role from .*grant pg_read_all_stats/,
    )
  })
  it('accepts roles that have no statements', () => {
    expect(readStatementStats(sessionWith([]), PERF_DEFAULTS)).toEqual([])
  })
})
