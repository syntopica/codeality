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
  it('finds the obsolete rows after the other counts', () => {
    const [finding] = obsoleteSnapshots(`
  Snapshots  1 written
             1 failed
             2 files obsolete 
             ↳ src/__snapshots__/b.test.mjs.snap
               · src/__snapshots__/c.test.mjs.snap
             1 obsolete
             ↳ src/a.test.mjs
               · old name 1

 Test Files  1 passed (1)
`)
    expect(finding?.message).toBe(
      '2 snapshot files and 1 snapshot are obsolete: no test asserts them',
    )
    expect(finding?.evidence).toEqual([
      'src/__snapshots__/b.test.mjs.snap',
      '· src/__snapshots__/c.test.mjs.snap',
      'src/a.test.mjs',
      '· old name 1',
    ])
  })
  it('does not list what an update removed', () => {
    expect(
      obsoleteSnapshots(
        '  Snapshots  1 files removed \n             ↳ b.snap\n',
      ),
    ).toEqual([])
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
