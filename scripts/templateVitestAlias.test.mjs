/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/ */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const templates = new URL('../templates/', import.meta.url)
const read = (path) => readFileSync(new URL(path, templates), 'utf8')

// Vitest does not read the `paths` of tsconfig.json.
test('every template that declares the @ alias for tsc declares it for vitest', () => {
  for (const template of ['ts-package', 'nestjs-app', 'astro-site']) {
    const { paths } = JSON.parse(
      read(`${template}/tsconfig.json`),
    ).compilerOptions
    assert.deepEqual(paths['@/*'], ['./src/*'], template)
    assert.match(
      read(`${template}/vitest.config.ts`),
      /'@': path\.resolve\(import\.meta\.dirname, '\.\/src'\)/,
      template,
    )
  }
})
