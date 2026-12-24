import { describe, expect, it } from 'vitest'

import { addsExportsOnly } from '@/tools/addsExportsOnly.js'
import { manifestExports } from '@/tools/manifestExports.js'

describe('addsExportsOnly', () => {
  const before = { './a': './a.ts', './icons/*': './icons/*.svg' }
  it('accepts a subpath nothing resolved before', () => {
    expect(addsExportsOnly(before, { ...before, './b': './b.ts' })).toBe(true)
  })
  it.each([
    ['a subpath a pattern covered', { ...before, './icons/x': './x.svg' }],
    ['a removed entry', { './a': './a.ts' }],
    ['a repointed entry', { ...before, './a': './b.ts' }],
    ['a map that is gone', undefined],
  ])('refuses %s', (_name, after) => {
    expect(addsExportsOnly(before, after)).toBe(false)
  })
  it('refuses a new order of conditions, which picks another file', () => {
    expect(
      addsExportsOnly(
        { '.': { import: './a.mjs', default: './a.cjs' } },
        { '.': { default: './a.cjs', import: './a.mjs' } },
      ),
    ).toBe(false)
  })
})

describe('manifestExports', () => {
  it('reads only a map of subpaths', () => {
    expect(manifestExports({ exports: { '.': './a.js' } })).toEqual({
      '.': './a.js',
    })
    expect(manifestExports({ exports: './a.js' })).toBeUndefined()
    expect(manifestExports({ exports: { import: './a.js' } })).toBeUndefined()
    expect(manifestExports({})).toBeUndefined()
    expect(manifestExports(null)).toBeUndefined()
  })
})
