import { describe, expect, it } from 'vitest'

import { registryRange } from '../src/conformance/registryRange.mjs'

const NAME = '@syntopica/tsconfig'

describe('registryRange', () => {
  it.each(['^0.7.3', '~1.2.0', '>=2.0.0', '0.1.0 - 0.3.2', '^0.1.0 || ^0.3.0'])(
    'keeps the registry range %s',
    (range) => {
      expect(registryRange(NAME, range)).toBe(range)
    },
  )

  it('follows an npm: alias of the same package only', () => {
    expect(registryRange(NAME, `npm:${NAME}@^0.1.0`)).toBe('^0.1.0')
    expect(registryRange(NAME, 'npm:@myfork/tsconfig@0.1.0')).toBeNull()
    expect(registryRange(NAME, `npm:${NAME}`)).toBeNull()
  })

  it.each([
    'workspace:*',
    'workspace:^0.1.0',
    'latest',
    'git+https://example.com/tsconfig.git#v0.1.0',
    'file:../vendor/tsconfig-0.1.0.tgz',
    'https://example.com/tsconfig-0.1.0.tgz',
    undefined,
  ])('returns null for %s', (specifier) => {
    expect(registryRange(NAME, specifier)).toBeNull()
  })
})
