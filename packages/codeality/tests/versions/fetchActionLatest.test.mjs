import { describe, expect, it } from 'vitest'

import { createVersionLookup } from '../../src/versions/createVersionLookup.mjs'
import { fetchActionLatest } from '../../src/versions/fetchActionLatest.mjs'

const line = (letter, tag) => `${letter.repeat(40)}\trefs/tags/${tag}`
const execWith =
  (output, calls = []) =>
  async (...args) => {
    calls.push(args[1].at(-1))
    return { stdout: output.join('\n') }
  }
const TAGS = [
  line('a', 'v9.0.0'),
  line('b', 'v10.0.0'),
  line('c', 'v10.0.0^{}'),
  line('c', 'v10'),
  line('e', 'v11.0.0-beta.1'),
  line('f', 'nightly'),
]

describe('the latest release of an action', () => {
  it('is the highest stable tag, at the commit an annotated tag points to', async () => {
    expect(
      await fetchActionLatest('owner/repo', { exec: execWith(TAGS) }),
    ).toEqual({ version: 'v10.0.0', commit: 'c'.repeat(40) })
  })

  it('is an error without a release tag', async () => {
    await expect(
      fetchActionLatest('o/r', { exec: execWith([line('a', 'nightly')]) }),
    ).rejects.toThrow('no release tag')
  })
})

describe('the tag an action is used at', () => {
  const calls = []
  const lookup = createVersionLookup({
    offline: false,
    exec: execWith(TAGS, calls),
  })
  it.each([
    ['v10', 'v10.0.0', 'c'],
    ['v9.0.0', 'v9.0.0', 'a'],
    ['nightly', 'nightly', 'f'],
  ])('%s is the release %s at its commit', async (tag, version, letter) => {
    expect(await lookup('action', `owner/repo@${tag}`)).toEqual({
      version,
      commit: letter.repeat(40),
      source: 'registry',
      status: 'ok',
    })
    expect(calls.at(-1)).toBe('https://github.com/owner/repo')
  })

  it('is unknown when it is a branch', async () => {
    expect(await lookup('action', 'owner/repo@v8')).toMatchObject({
      status: 'unknown',
      version: null,
    })
  })
})
