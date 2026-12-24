import { expect, it } from 'vitest'

import { ranWithCoverage } from '@/measure/ranWithCoverage.js'

it.each([
  ['the report of a terminal reporter', ' % Coverage report from v8\n', true],
  [
    'the provider line alone, as json or html reporters leave it',
    '\n RUN  v5.1.2 /repo\n      Coverage enabled with v8\n\n ✓ a.test.ts\n',
    true,
  ],
  [
    'the provider line in colour',
    '\u001B[2m      Coverage enabled with \u001B[22m\u001B[33mv8\u001B[39m\n',
    true,
  ],
  ['neither line', '\n RUN  v5.1.2 /repo\n\n ✓ a.test.ts\n', false],
])('reads coverage from %s', (_, stdout, expected) => {
  expect(ranWithCoverage(stdout)).toBe(expected)
})
