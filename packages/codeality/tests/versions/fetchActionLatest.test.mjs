import { describe, expect, it } from 'vitest'

import { createVersionLookup } from '../../src/versions/createVersionLookup.mjs'

const line = (letter, tag) => `${letter.repeat(40)}\trefs/tags/${tag}`
const lookupWith = (output, calls = []) =>
  createVersionLookup({
    offline: false,
    exec: async (...args) => {
      calls.push(args[1].at(-1))
      return { stdout: output.join('\n') }
    },
  })

describe('the latest release of an action', () => {
  it('is the highest stable tag, at the commit an annotated tag points to', async () => {
    const calls = []
    const lookup = lookupWith(
      [
        line('a', 'v9.0.0'),
        line('b', 'v10.0.0'),
        line('c', 'v10.0.0^{}'),
        line('d', 'v10'),
        line('e', 'v11.0.0-beta.1'),
      ],
      calls,
    )
    const found = await lookup('action', 'owner/repo')
    expect(found).toEqual({
      version: 'v10.0.0',
      commit: 'c'.repeat(40),
      source: 'registry',
      status: 'ok',
    })
    await lookup('action', 'owner/repo')
    expect(calls).toEqual(['https://github.com/owner/repo'])
  })

  it('is unknown without a release tag', async () => {
    const found = await lookupWith([line('a', 'nightly')])('action', 'o/r')
    expect(found).toMatchObject({ status: 'unknown', version: null })
  })
})
