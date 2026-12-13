import { describe, expect, it } from 'vitest'

import { migrationsAfter } from '@/sql/migrationsAfter.js'

const file = (name: string) => ({ path: `m/${name}`, statements: [] })
const set = [
  file('20261212130000_a.sql'),
  file('20261212130001_b.sql'),
  file('init.sql'),
]

describe('migrationsAfter', () => {
  it('keeps files strictly after the version, plus unversioned ones', () => {
    expect(migrationsAfter(set, '20261212130000').map((f) => f.path)).toEqual([
      'm/20261212130001_b.sql',
      'm/init.sql',
    ])
  })
  it('keeps everything when unset', () => {
    expect(migrationsAfter(set, undefined)).toEqual(set)
  })
})
