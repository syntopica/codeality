import assert from 'node:assert/strict'
import { test } from 'node:test'

import { pubVersionState } from './pubVersionState.mjs'

test('200 means the version is already on pub.dev', () => {
  assert.equal(pubVersionState(200), 'published')
})

test('404 means the version still has to be published', () => {
  assert.equal(pubVersionState(404), 'unpublished')
})

test('any other status is an error, never a guess', () => {
  assert.throws(() => pubVersionState(503), /HTTP 503/)
  assert.throws(() => pubVersionState(429), /HTTP 429/)
})
