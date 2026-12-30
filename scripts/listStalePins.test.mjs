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
  { path: 'pins.mjs', text: `uses: 'o/one@${NEW}',\n    tag: 'v2.0.0',` },
]
const TAGS = new Map([
  ['v1.0.0', OLD],
  ['v2.0.0', NEW],
  ['v2', NEW],
])

test('names each file whose pin is behind, and asks once per action', async () => {
  const asked = []
  const stale = await listStalePins(files, {
    tags: async (name) => {
      asked.push(name)
      return TAGS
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

test('names a noted version that is at another commit or gone', async () => {
  const pinned = [
    ...files,
    { path: 'plain.yml', text: `uses: o/one@${OLD} # 1.0.0` },
    { path: 'gone.yml', text: `uses: o/one@${OLD} # v0.9.0` },
    { path: 'major.yml', text: `uses: o/one@${OLD} # v2` },
  ]
  const movedWith = async (tags) => {
    const stale = await listStalePins(pinned, {
      skip: ['o/two'],
      tags: async () => new Map(tags),
    })
    return stale.flatMap(({ moved }) => moved)
  }
  assert.deepEqual(await movedWith(TAGS), ['gone.yml: v0.9.0'])
  // Neither is the latest release, and the last one is.
  assert.deepEqual(await movedWith([...TAGS, ['v1.0.0', NEW]]), [
    'ci.yml: v1.0.0',
    'gone.yml: v0.9.0',
    'plain.yml: 1.0.0',
  ])
  assert.deepEqual(await movedWith([...TAGS, ['v2.0.0', OLD]]), [
    'gone.yml: v0.9.0',
    'pins.mjs: v2.0.0',
  ])
})

test('a release it cannot read is an error, not a current pin', async () => {
  await assert.rejects(
    listStalePins(files, {
      tags: async () => {
        throw new Error('offline')
      },
    }),
    /offline/,
  )
  await assert.rejects(
    listStalePins(files, { tags: async () => new Map([['nightly', NEW]]) }),
    /no release tag/,
  )
  assert.deepEqual(await listStalePins(files, { skip: ['o/one', 'o/two'] }), [])
})

test('a git requirement pinned to a commit is no action', async () => {
  const stale = await listStalePins(
    [
      {
        path: 'ci.yml',
        text: `run: pipx run --spec git+https://github.com/owner/tool@${'a'.repeat(40)} tool`,
      },
    ],
    { tags: () => assert.fail('looked up a repository that is no action') },
  )
  assert.deepEqual(stale, [])
})
