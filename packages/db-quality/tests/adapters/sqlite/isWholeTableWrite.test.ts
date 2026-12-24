import { describe, expect, it } from 'vitest'

import { isWholeTableWrite } from '@/adapters/sqlite/isWholeTableWrite.js'

describe('isWholeTableWrite', () => {
  it('accepts a DELETE or UPDATE with no WHERE', () => {
    expect(isWholeTableWrite('DELETE FROM jobs')).toBe(true)
    expect(isWholeTableWrite("update jobs set state = 'a'")).toBe(true)
  })
  it('rejects a filtered write and a read', () => {
    expect(isWholeTableWrite('DELETE FROM jobs WHERE id = ?1')).toBe(false)
    expect(isWholeTableWrite('SELECT * FROM jobs')).toBe(false)
  })
  it('looks for the WHERE of the statement, not of a subquery or a quoted name', () => {
    expect(
      isWholeTableWrite(
        'UPDATE jobs SET n = (SELECT count(*) FROM runs WHERE runs.job_id = jobs.id)',
      ),
    ).toBe(true)
    expect(isWholeTableWrite('UPDATE jobs SET "where" = 1')).toBe(true)
    expect(
      isWholeTableWrite(
        'UPDATE jobs SET n = (SELECT 1 FROM runs WHERE a = 1) WHERE id = ?1',
      ),
    ).toBe(false)
  })
})
