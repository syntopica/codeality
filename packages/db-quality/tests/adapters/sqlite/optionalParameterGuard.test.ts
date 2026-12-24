import { describe, expect, it } from 'vitest'

import { optionalParameterGuard } from '@/adapters/sqlite/optionalParameterGuard.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

describe('optionalParameterGuard', () => {
  it('flags every parameter spelling on the line of the guard', () => {
    const set = migrationSetFrom({
      'jobs_list.sql': [
        '-- optional state filter',
        'SELECT id FROM jobs',
        "WHERE (?1 IS NULL OR instr(',' || ?1 || ',', ',' || state || ',') > 0);",
        'SELECT id FROM jobs WHERE :state is null or state = :state;',
        'SELECT id FROM jobs WHERE (state = @s OR @s IS NULL);',
        'SELECT id FROM jobs WHERE $kind IS NULL OR kind = $kind;',
        'SELECT id FROM jobs WHERE ? IS NULL OR kind = ?;',
      ].join('\n'),
    })
    expect(
      optionalParameterGuard.run(set).map((f) => [f.line, f.subject]),
    ).toEqual([
      [3, '?1'],
      [4, ':state'],
      [5, '@s'],
      [6, '$kind'],
      [7, '?'],
    ])
    expect(optionalParameterGuard.run(set)[0]).toMatchObject({
      code: 'BDB404',
      severity: 'error',
      path: 'jobs_list.sql',
    })
  })
  it('accepts a plain filter, a column null test and a guard in a comment', () => {
    const set = migrationSetFrom({
      'q.sql': [
        '-- was: ?1 IS NULL OR state = ?1',
        'SELECT id FROM jobs WHERE state IN (SELECT value FROM json_each(?1));',
        'SELECT id FROM jobs WHERE finished_at IS NULL OR state = ?1;',
        'SELECT CASE WHEN ?1 IS NULL THEN 0 ELSE 1 END;',
      ].join('\n'),
    })
    expect(optionalParameterGuard.run(set)).toEqual([])
  })
  it('accepts a guard that computes a value: a CASE condition, a SET list, a SELECT list', () => {
    const set = migrationSetFrom({
      'q.sql': [
        "UPDATE jobs SET status = CASE WHEN ?1 IS NULL OR ?1 = '' THEN status ELSE ?1 END WHERE id = ?2;",
        'UPDATE jobs SET urgent = (?1 IS NULL OR n > ?1) WHERE id = ?2;',
        'SELECT id, (?1 IS NULL OR n > ?1) AS due FROM jobs WHERE id = ?2;',
        'SELECT id FROM jobs WHERE status = CASE WHEN (:s IS NULL OR 0) THEN 1 ELSE :s END;',
      ].join('\n'),
    })
    expect(optionalParameterGuard.run(set)).toEqual([])
  })
  it('still reports a guard that filters, after an accepted one or inside a subquery', () => {
    const set = migrationSetFrom({
      'q.sql': [
        'SELECT CASE WHEN ?1 IS NULL OR 0 THEN 1 END FROM jobs',
        'WHERE (?2 IS NULL OR state = ?2);',
        'UPDATE jobs SET n = (SELECT count(*) FROM runs WHERE ?3 IS NULL OR a = ?3) WHERE id = ?1;',
        'WITH x AS (SELECT id FROM jobs WHERE (?4 IS NULL OR a = ?4)) SELECT * FROM x;',
        'SELECT 1 FROM jobs j JOIN runs r ON r.id = j.id AND (?5 IS NULL OR r.a = ?5);',
        'SELECT state FROM jobs GROUP BY state HAVING ?6 IS NULL OR count(*) > ?6;',
        'SELECT CASE WHEN EXISTS (SELECT 1 FROM runs WHERE a = ?7 OR ?7 IS NULL) THEN 1 END;',
        'SELECT id FROM jobs WHERE a > :set AND (?8 IS NULL OR b = ?8);',
        'SELECT id FROM jobs WHERE CASE WHEN a THEN b END = 1 AND (?9 IS NULL OR c = ?9);',
      ].join('\n'),
    })
    expect(
      optionalParameterGuard.run(set).map((f) => [f.line, f.subject]),
    ).toEqual([
      [2, '?2'],
      [3, '?3'],
      [4, '?4'],
      [5, '?5'],
      [6, '?6'],
      [7, '?7'],
      [8, '?8'],
      [9, '?9'],
    ])
  })
})
