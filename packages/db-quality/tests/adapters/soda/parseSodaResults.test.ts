import { describe, expect, it } from 'vitest'

import { parseSodaResults } from '@/adapters/soda/parseSodaResults.js'

const json = JSON.stringify({
  checks: [
    {
      name: 'duplicate_count(email) = 0',
      outcome: 'fail',
      table: 'users',
      column: 'email',
    },
    { name: 'row_count > 0', outcome: 'pass', table: 'users' },
    {
      name: 'missing_count(id) = 0',
      outcome: 'warn',
      table: 'users',
      column: 'id',
    },
  ],
})

describe('parseSodaResults', () => {
  it('reports failed and warned checks only', () => {
    expect(
      parseSodaResults(json, 'db-quality/soda', []).map((f) => [
        f.code,
        f.severity,
        f.subject,
        f.path,
        f.message,
      ]),
    ).toEqual([
      [
        'BDB700/duplicate_count(email) = 0',
        'error',
        'users.email',
        'db-quality/soda/checks.yml',
        'check failed: duplicate_count(email) = 0',
      ],
      [
        'BDB700/missing_count(id) = 0',
        'error',
        'users.id',
        'db-quality/soda/checks.yml',
        'check warned: missing_count(id) = 0',
      ],
    ])
  })
  it('fails on a check that was not evaluated and on a scan with errors', () => {
    const errored = JSON.stringify({
      hasErrors: true,
      checks: [
        { name: 'row_count > 0', outcome: 'pass' },
        { name: 'missing_count(gone) = 0', outcome: null },
      ],
    })
    expect(() => parseSodaResults(errored, 'd', [])).toThrow(
      'soda did not evaluate: missing_count(gone) = 0',
    )
    expect(() =>
      parseSodaResults('{"hasErrors":true,"checks":[]}', 'd', []),
    ).toThrow('soda scan finished with errors')
  })
  it('drops disabled checks', () => {
    expect(
      parseSodaResults(json, 'd', [
        { code: 'BDB700/duplicate_count(email) = 0', reason: 'test' },
      ]).map((f) => f.code),
    ).toEqual(['BDB700/missing_count(id) = 0'])
  })
  it('fails on a scan that evaluated no checks, but not on one whose checks are disabled', () => {
    expect(() =>
      parseSodaResults('{"hasErrors":false,"checks":[]}', 'd', []),
    ).toThrow('soda evaluated no checks')
    expect(
      parseSodaResults('{"checks":[{"name":"a","outcome":"fail"}]}', 'd', [
        { code: 'BDB700/a', reason: 'test' },
      ]),
    ).toEqual([])
  })
  it('names the cause Soda logged, bounded and without the secrets', () => {
    const logs = [
      { level: 'info', message: 'Soda Core 3.5.6' },
      { level: 'error', message: 'no login\n  for "s3cret"' },
      { level: 'error', message: 'x'.repeat(2000) },
    ]
    const failure = (checks: unknown[]): string => {
      try {
        parseSodaResults(
          JSON.stringify({ hasErrors: true, checks, logs }),
          'd',
          [],
          ['s3cret', ''],
        )
      } catch (error) {
        return String(error)
      }
      return ''
    }
    expect(failure([])).toContain(
      'soda scan finished with errors: no login for "***"; xxx',
    )
    expect(failure([]).length).toBeLessThan(700)
    expect(failure([{ name: 'row_count > 0', outcome: null }])).toContain(
      'soda did not evaluate: row_count > 0: no login for "***"',
    )
  })
})
