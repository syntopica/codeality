import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { ESLINT_CONFIG_NAMES } from '../eslint/eslintConfigNames.mjs'

export async function hasEslintConfig(root) {
  for (const f of ESLINT_CONFIG_NAMES) {
    try {
      await access(resolve(root, f))
      return true
    } catch {
      /* next */
    }
  }
  return false
}
