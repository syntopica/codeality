import { describe, expect, it } from 'vitest'

import { createTestingConfig } from '../src/testing'
import { lintProject } from './lintProject'

const lint = async (files: Record<string, string>) =>
  lintProject(createTestingConfig, files)

const FOCUSED = `it.only('adds', () => {
  expect(1 + 1).toBe(2)
})
`

const QUERY = `import { expect, it } from 'vitest'
import { render } from '@testing-library/react'

it('shows the title', () => {
  const { getByRole } = render(null)
  expect(getByRole('heading')).toBeTruthy()
})
`

const PLAYWRIGHT = `import { expect, test } from '@playwright/test'

test('shows the title', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading')).toBeVisible()
})
`

const NODE_TEST = `import assert from 'node:assert/strict'
import { test } from 'node:test'

test('adds', () => {
  assert.equal(1 + 1, 2)
})
`

describe('testing preset', () => {
  it.each([
    'src/a.test.js',
    'src/a.test.jsx',
    'src/a.spec.mjs',
    'src/a.test.cjs',
    'tests/a.js',
    'test/a.mjs',
    'src/__tests__/a.js',
  ])('reports a focused test in %s', async (name) => {
    expect(await lint({ [name]: FOCUSED })).toEqual({
      [name]: ['vitest/no-focused-tests'],
    })
  })

  it('leaves Playwright specs out of the Testing Library rules', async () => {
    const results = await lint({
      'e2e/home.spec.js': PLAYWRIGHT,
      'playwright/home.spec.js': PLAYWRIGHT,
      'src/title.test.js': QUERY,
    })

    expect(results).toEqual({
      'e2e/home.spec.js': [],
      'playwright/home.spec.js': [],
      'src/title.test.js': ['testing-library/prefer-screen-queries'],
    })
  })

  it('has nothing to say about a node:test suite', async () => {
    expect(await lint({ 'tests/add.test.mjs': NODE_TEST })).toEqual({
      'tests/add.test.mjs': [],
    })
  })
})
