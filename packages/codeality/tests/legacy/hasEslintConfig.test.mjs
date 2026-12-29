import { describe, expect, it } from 'vitest'

import { readEslintConfig } from '../../src/eslint/readEslintConfig.mjs'
import { hasEslintConfig } from '../../src/legacy/hasEslintConfig.mjs'
import { writeTree } from '../npm/writeTree.mjs'

const NAMES = ['js', 'mjs', 'cjs', 'ts', 'mts', 'cts'].map(
  (extension) => `eslint.config.${extension}`,
)

describe('hasEslintConfig', () => {
  it.each(NAMES)('accepts %s', async (name) => {
    const root = await writeTree({ [name]: 'export default []\n' })
    expect(await hasEslintConfig(root)).toBe(true)
    expect((await readEslintConfig(root))?.path).toBe(name)
  })
})
