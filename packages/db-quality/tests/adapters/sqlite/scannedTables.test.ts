import { describe, expect, it } from 'vitest'

import { scannedTables } from '@/adapters/sqlite/scannedTables.js'

const names = {
  tables: new Map([
    ['jobs', 'jobs'],
    ['message_placements', 'message_placements'],
    ['recent', 'recent'],
    ['small', 'small'],
  ]),
  views: new Map<string, string>(),
}

describe('scannedTables', () => {
  it('resolves aliases to their tables', () => {
    expect(
      scannedTables(
        'SELECT count(*) FROM messages m JOIN message_placements AS p ON p.id = m.id, jobs j',
        [
          'SCAN p USING COVERING INDEX pk',
          'SCAN j',
          'SEARCH m USING INTEGER PRIMARY KEY (rowid=?)',
        ],
        names,
      ).map((scan) => [scan.table, scan.kind]),
    ).toEqual([
      ['message_placements', 'index'],
      ['jobs', 'table'],
    ])
  })
  it('ignores CTEs, even one shadowing a table, and unknown names', () => {
    expect(
      scannedTables(
        'WITH recent AS (SELECT id FROM jobs WHERE state = ?1), x(a) AS MATERIALIZED (SELECT 1) SELECT * FROM recent, x, (SELECT 1) s',
        ['SCAN recent', 'SCAN x', 'SCAN s', 'SCAN (subquery-3)'],
        names,
      ),
    ).toEqual([])
  })
  it('does not take a keyword for an alias', () => {
    expect(
      scannedTables(
        'SELECT id FROM jobs WHERE state = ?1',
        ['SCAN jobs'],
        names,
      ).map((scan) => scan.table),
    ).toEqual(['jobs'])
  })
  it('matches the arms of a UNION to the plan rows by their order', () => {
    const union = (first: string, second: string): string =>
      `SELECT x.id FROM ${first} x WHERE x.a = ?1 UNION ALL SELECT x.id FROM ${second} x WHERE x.a = ?1`
    const tablesOf = (statement: string, details: string[]): string[] =>
      scannedTables(statement, details, names).map((scan) => scan.table)
    expect(tablesOf(union('jobs', 'small'), ['SCAN x', 'SCAN x'])).toEqual([
      'jobs',
      'small',
    ])
    expect(
      tablesOf(union('jobs', 'small'), [
        'SEARCH x USING INDEX ja (a=?)',
        'SCAN x',
      ]),
    ).toEqual(['small'])
  })
})
