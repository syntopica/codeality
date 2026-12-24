import { expect, it } from 'vitest'

import { latestCoverageOptions } from '@/measure/latestCoverageOptions.js'

const FILTER = 'a.test.ts'
const RERUN = [
  '--coverage.enabled=false',
  '--coverage.reportsDirectory=/tmp/scratch',
  '--coverage.thresholds.autoUpdate=false',
]

it.each([
  ['--opt=value', ['--coverage.enabled=true'], []],
  ['a bare switch before a filter', ['--coverage.enabled', FILTER], [FILTER]],
  ['a negated switch', ['--no-coverage.enabled'], []],
  ['--opt value', ['--coverage.enabled', 'true', FILTER], [FILTER]],
  [
    'a directory as the next argument',
    ['--coverage', '--coverage.reportsDirectory', 'cc', FILTER],
    ['--coverage', FILTER],
  ],
  ['a threshold margin', ['--coverage.thresholds.autoUpdate', '90'], []],
  [
    'options the rerun does not set',
    [
      '--coverage.provider=v8',
      '--coverage.reporter=json',
      '--coverage.reporter=lcov',
    ],
    [
      '--coverage.provider=v8',
      '--coverage.reporter=json',
      '--coverage.reporter=lcov',
    ],
  ],
])('lets the rerun replace %s', (_, given, kept) => {
  expect(latestCoverageOptions([...given, ...RERUN])).toEqual([
    ...kept,
    ...RERUN,
  ])
})

it('leaves an option given once and everything after -- alone', () => {
  const args = [
    '--coverage.enabled=true',
    '--',
    '--coverage.enabled=false',
    '--coverage.enabled=true',
  ]
  expect(latestCoverageOptions(args)).toEqual(args)
})
