import { describe, expect, it } from 'vitest'

import { obsoleteSnapshots } from '@/rules/obsoleteSnapshots.js'

const SUMMARY = ` ✓ src/a.test.mjs (1 test) 303ms

  Snapshots  1 obsolete
             ↳ src/a.test.mjs
               · snap 1

 Test Files  1 passed (1)
`

describe('obsoleteSnapshots', () => {
  it('flags the obsolete block of the summary with its file and name', () => {
    const [finding] = obsoleteSnapshots(SUMMARY)
    expect(finding?.rule).toBe('obsolete-snapshots')
    expect(finding?.message).toBe(
      '1 snapshot is obsolete: no test asserts them',
    )
    expect(finding?.evidence).toEqual(['src/a.test.mjs', '· snap 1'])
  })
  it('passes a summary whose snapshots are all used', () => {
    expect(
      obsoleteSnapshots('  Snapshots  3 passed\n Test Files  1 passed (1)\n'),
    ).toEqual([])
  })
  it('passes output with no snapshot line', () => {
    expect(obsoleteSnapshots(' Test Files  1 passed (1)\n')).toEqual([])
  })
})
