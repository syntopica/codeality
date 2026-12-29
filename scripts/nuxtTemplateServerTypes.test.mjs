/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/nuxt-app */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const template = new URL('../templates/nuxt-app/', import.meta.url)
const read = (path) => JSON.parse(readFileSync(new URL(path, template), 'utf8'))

// Middleware, plugins and tasks are imported by nothing, so only the server
// project of Nuxt puts them in a program.
test('the nuxt-app template type-checks and lints every server file', () => {
  assert.match(
    read('package.json').scripts['type-check'],
    /vue-tsc --noEmit -p \.nuxt\/tsconfig\.server\.json/,
  )
  // The ESLint project service takes the nearest tsconfig.json of a file.
  assert.equal(
    read('server/tsconfig.json').extends,
    '../.nuxt/tsconfig.server.json',
  )
})
