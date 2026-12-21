import { expect, it } from 'vitest'
import { createDepCruiserConfig } from '../src/dependency-cruiser'

it.each([
  ['coverage/lcov-report/sorter.js', true],
  ['apps/web/coverage/lcov-report/sorter.js', true],
  ['apps/web/dist/index.js', true],
  ['src/lib/coverage/checkCoverage.ts', false],
  ['apps/web/src/coverage/index.ts', false],
])('excludes build output and reports only: %s is %s', (file, excluded) => {
  const exclude = createDepCruiserConfig().options?.exclude as {
    path: string[]
  }
  // eslint-disable-next-line security/detect-non-literal-regexp -- the patterns under test
  const matches = (path: string) => new RegExp(path).test(file)
  expect(exclude.path.some(matches)).toBe(excluded)
})
