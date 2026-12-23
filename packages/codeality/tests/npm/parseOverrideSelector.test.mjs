import { expect, it } from 'vitest'

import { parseOverrideSelector } from '../../src/npm/parseOverrideSelector.mjs'

it.each([
  ['foo', { name: 'foo', range: null, parent: null }],
  ['@s/foo@1', { name: '@s/foo', range: '1', parent: null }],
  [
    'foo@>=2.0.0 <2.1.4',
    { name: 'foo', range: '>=2.0.0 <2.1.4', parent: null },
  ],
  ['foo@^1 || >3', { name: 'foo', range: '^1 || >3', parent: null }],
  ['a>b', { name: 'b', range: null, parent: { name: 'a', range: null } }],
  [
    '@s/a@^1.2.0>b@<2',
    { name: 'b', range: '<2', parent: { name: '@s/a', range: '^1.2.0' } },
  ],
])('reads %s', (selector, expected) => {
  expect(parseOverrideSelector(selector)).toEqual(expected)
})
