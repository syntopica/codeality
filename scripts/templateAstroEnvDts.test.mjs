/* eslint-disable security/detect-non-literal-fs-filename -- the path is under templates/astro-site */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'

// TypeScript leaves x.d.ts out of the program when x.ts sits beside it, and
// src/env.d.ts is the file Astro documents for the project's own types.
test('the astro-site template leaves src/env.d.ts usable', () => {
  const module = new URL('../templates/astro-site/src/env.ts', import.meta.url)
  assert.equal(existsSync(module), false)
})
