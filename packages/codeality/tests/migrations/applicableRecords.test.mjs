import { describe, expect, it } from 'vitest'

import { applicableRecords } from '../../src/migrations/applicableRecords.mjs'

const record = (pkg, version) => ({
  id: `${pkg}-${version}`,
  package: pkg,
  version,
})
const RECORDS = [
  record('@syntopica/test-quality', '0.8.0'),
  record('@syntopica/test-quality', '0.8.1'),
  record('@syntopica/ui-quality', '0.8.1'),
]

describe('applicableRecords', () => {
  it('keeps the package records after the stamp, up to the installed version', () => {
    const ids = (from, to) =>
      applicableRecords(RECORDS, {
        package: '@syntopica/test-quality',
        from,
        to,
      }).map((r) => r.id)
    expect(ids('0.0.0', '0.8.1')).toEqual([
      '@syntopica/test-quality-0.8.0',
      '@syntopica/test-quality-0.8.1',
    ])
    expect(ids('0.8.0', '0.8.1')).toEqual(['@syntopica/test-quality-0.8.1'])
    expect(ids('0.0.0', '0.7.9')).toEqual([])
  })
})
