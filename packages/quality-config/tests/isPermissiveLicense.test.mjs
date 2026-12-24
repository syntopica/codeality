import { expect, it } from 'vitest'

import { isPermissiveLicense } from '../bin/isPermissiveLicense.mjs'

it.each([
  ['MIT', true],
  ['(MIT OR GPL-3.0-only)', true],
  ['GPL-3.0-only OR MIT', true],
  ['MIT AND ISC', true],
  ['MIT AND GPL-3.0-only', false],
  ['MIT AND (GPL-3.0-only OR ISC)', true],
  ['(MIT AND GPL-3.0-only) OR LGPL-3.0-only', false],
  ['GPL-3.0-only AND MIT OR ISC', true],
  ['GPL-3.0-only OR MIT AND LGPL-3.0-only', false],
  ['Apache-2.0 WITH LLVM-exception', true],
  ['GPL-2.0-only WITH Classpath-exception-2.0', false],
  ['Apache-2.0+', true],
  ['GPL-3.0-only', false],
  ['SEE LICENSE IN LICENSE.md', false],
  ['UNLICENSED', false],
  ['(MIT', false],
  ['MIT GPL-3.0-only', false],
  ['MIT OR', false],
  ['', false],
  [undefined, false],
])('%s is permissive: %s', (license, expected) => {
  expect(isPermissiveLicense(license)).toBe(expected)
})
