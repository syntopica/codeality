import { describe, expect, it } from 'vitest'

import { domSetupImports } from '@/inventory/domSetupImports.js'

describe('domSetupImports', () => {
  // verticagtm src/test/setup.ts, 2026-12-15: the import that every node
  // file loaded.
  it.each([
    [
      "import '@testing-library/jest-dom/vitest'",
      '@testing-library/jest-dom/vitest',
    ],
    [
      "import {\n  render,\n  screen,\n} from '@testing-library/react'",
      '@testing-library/react',
    ],
    ["const { JSDOM } = require('jsdom')", 'jsdom'],
    ['import { Window } from "happy-dom"', 'happy-dom'],
  ])('finds the module %s loads', (source, module) => {
    expect(domSetupImports(source)).toEqual([module])
  })
  // False positives: a lazy vi.mock factory and a dynamic import load nothing
  // until used, a type-only import is erased, and a node module is not DOM.
  it.each([
    "vi.mock('@testing-library/react', async (importOriginal) => factory(importOriginal))",
    "const load = () => import('@testing-library/jest-dom/vitest')",
    "import type * as TestingLibrary from '@testing-library/react'",
    "import { afterEach, vi } from 'vitest'",
    "// see '@testing-library/react' for why",
  ])('ignores %s', (source) => {
    expect(domSetupImports(source)).toEqual([])
  })
})
