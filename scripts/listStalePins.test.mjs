import assert from 'node:assert/strict'
import { test } from 'node:test'

import { listStalePins } from './listStalePins.mjs'

const OLD = 'a'.repeat(40)
const NEW = 'b'.repeat(40)
const files = [
  {
    path: 'ci.yml',
    text: `uses: o/one@${OLD} # v1.0.0\nuses: o/two/sub@${NEW}`,
  },
  { path: 'pins.mjs', text: `uses: 'o/one@${NEW}'` },
]

test('names each file whose pin is behind, and asks once per action', async () => {
  const asked = []
  const stale = await listStalePins(files, {
    latest: async (name) => {
      asked.push(name)
      return { version: 'v2.0.0', commit: NEW }
    },
  })
  assert.deepEqual(asked, ['o/one', 'o/two'])
  assert.deepEqual(stale, [
    {
      name: 'o/one',
      version: 'v2.0.0',
      commit: NEW,
      paths: ['ci.yml'],
      moved: [],
    },
  ])
})

test('tells a tag that moved from a pin that is behind', async () => {
  const [{ paths, moved }] = await listStalePins(
    [...files, { path: 'old.yml', text: `uses: 'o/one@${OLD}' # v0.9.0` }],
    {
      skip: ['o/two'],
      latest: async () => ({ version: 'v1.0.0', commit: NEW }),
    },
  )
  assert.deepEqual(paths, ['ci.yml', 'old.yml'])
  assert.deepEqual(moved, ['ci.yml'])
})

test('a release it cannot read is an error, not a current pin', async () => {
  await assert.rejects(
    listStalePins(files, {
      latest: async () => {
        throw new Error('offline')
      },
    }),
    /offline/,
  )
  assert.deepEqual(await listStalePins(files, { skip: ['o/one', 'o/two'] }), [])
})
