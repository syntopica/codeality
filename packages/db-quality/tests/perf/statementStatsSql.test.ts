import { describe, expect, it } from 'vitest'

import { PLANNABLE_STATEMENT } from '@/perf/PLANNABLE_STATEMENT.js'
import { statementStatsSql } from '@/perf/statementStatsSql.js'

describe('statementStatsSql', () => {
  const sql = statementStatsSql(['authenticated', 'anon'], [])
  it('keeps plannable DML only, so no utility statement text is ever stored', () => {
    expect(sql).toContain(`s.query ~* '${PLANNABLE_STATEMENT}'`)
  })
  it('matches perf.ignore on the whole text, not on the 200 characters that are stored', () => {
    const ignoring = statementStatsSql(['anon'], ['nightly_report'])
    expect(ignoring).toContain("strpos(t.whole, E'nightly_report') = 0")
    expect(ignoring).toContain('left(t.whole, 200) as text')
  })
  it('matches the platform noise on the whole statement', () => {
    expect(sql).toContain("t.statement !~* 'pg_timezone_names'")
    expect(sql).toContain("t.statement !~ '^SELECT wal->>'")
  })
  it('quotes a fragment so that it stays a literal', () => {
    expect(statementStatsSql(['anon'], [String.raw`it's \d`])).toContain(
      String.raw`strpos(t.whole, E'it''s \\d') = 0`,
    )
  })
  it('returns the rows the server hides, so they are not taken for no traffic', () => {
    expect(sql).toContain('s.queryid is null or')
  })
  it('names the application roles', () => {
    expect(sql).toContain("r.rolname in ('authenticated', 'anon')")
  })
  it('reads the current database only, so one queryid in two databases never pairs wrongly', () => {
    expect(sql).toContain(
      'and s.dbid = (select oid from pg_database where datname = current_database())',
    )
  })
})
