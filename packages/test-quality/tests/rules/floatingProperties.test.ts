import { describe, expect, it } from 'vitest'

import { floatingProperties } from '@/rules/floatingProperties.js'

const NS = "import * as fc from 'fast-check'\n"
const lines = (source: string, file = 'a.test.ts'): string[] =>
  floatingProperties(
    [
      { file, project: 'a', environment: 'node' },
      { file, project: 'b', environment: 'node' },
    ],
    () => source,
  ).flatMap(({ evidence }) => evidence)

describe('floatingProperties', () => {
  it.each([
    [
      'asyncProperty',
      `${NS}it('x', () => { fc.assert(fc.asyncProperty(a, p)) })`,
    ],
    [
      'a property with an async predicate',
      `${NS}it('x', () => { fc.assert(fc.property(a, async () => {})) })`,
    ],
    [
      'a property with hooks',
      `${NS}it('x', () => { fc.assert(fc.asyncProperty(a, p).beforeEach(h)) })`,
    ],
    [
      'a property behind void',
      `${NS}it('x', () => { void fc.assert(fc.asyncProperty(a, p)) })`,
    ],
    [
      'named imports',
      `import { assert as check, asyncProperty } from 'fast-check'\ncheck(asyncProperty(a, p))`,
    ],
    [
      'the vitest package',
      `import { fc, it } from '@fast-check/vitest'\nfc.assert(fc.asyncProperty(a, p))`,
    ],
  ])('reports %s once, with its line', (_name, source) => {
    expect(lines(source)).toEqual(['a.test.ts:2'])
  })

  it.each([
    [
      'awaited',
      `${NS}it('x', async () => { await fc.assert(fc.asyncProperty(a, p)) })`,
    ],
    [
      'returned',
      `${NS}it('x', () => { return fc.assert(fc.asyncProperty(a, p)) })`,
    ],
    [
      'returned by an arrow',
      `${NS}it('x', () => fc.assert(fc.asyncProperty(a, p)))`,
    ],
    ['synchronous', `${NS}fc.assert(fc.property(a, () => true))`],
    [
      'void over synchronous',
      `${NS}void fc.assert(fc.property(a, () => true))`,
    ],
    ['chained', `${NS}void fc.assert(fc.asyncProperty(a, p)).catch(h)`],
    ['another operator', `${NS}!fc.assert(fc.asyncProperty(a, p))`],
    [
      'another assert',
      `${NS}import assert from 'node:assert'\nassert(asyncProperty(a, p))`,
    ],
    ['not valid code', `${NS}it(`],
    ['without fast-check', `fc.assert(fc.asyncProperty(a, p))`],
  ])('is silent when %s', (_name, source) => {
    expect(lines(source)).toEqual([])
  })
})
