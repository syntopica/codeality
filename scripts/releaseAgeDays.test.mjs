import assert from 'node:assert/strict'
import { test } from 'node:test'

import { releaseAgeDays } from './releaseAgeDays.mjs'

const now = Date.parse('2026-12-10T00:00:00Z')
const answer = (status, body) => async () => ({
  status,
  ok: status === 200,
  json: async () => body,
})

test('counts the days since GitHub published the release', async () => {
  const fetch = answer(200, { published_at: '2026-12-07T00:00:00Z' })
  assert.equal(await releaseAgeDays('o/r', 'v1.0.0', { fetch, now }), 3)
})

test('is null without a release or a date', async () => {
  for (const fetch of [answer(404, {}), answer(200, {})]) {
    assert.equal(await releaseAgeDays('o/r', 'v1.0.0', { fetch, now }), null)
  }
})

test('a refused request is an error, not an unknown age', async () => {
  await assert.rejects(
    releaseAgeDays('o/r', 'v1.0.0', { fetch: answer(403, {}), now }),
    /GitHub answered 403/,
  )
})
