/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/ */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const templates = new URL('../templates/', import.meta.url)

test('the ESLint scripts of a template cover what its pre-commit hook lints', () => {
  for (const name of readdirSync(templates)) {
    const manifest = new URL(`${name}/package.json`, templates)
    if (!existsSync(manifest)) continue
    const { scripts } = JSON.parse(readFileSync(manifest, 'utf8'))
    for (const script of ['lint', 'lint:fix', 'lint:suppress', 'lint:prune']) {
      assert.match(scripts[script], /\beslint \. --/, `${name} ${script}`)
    }
  }
})
