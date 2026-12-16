import { describe, expect, it } from 'vitest'

import { createVersionLookup } from '../../src/versions/createVersionLookup.mjs'

const catalogs = {
  npm: { '@syntopica/eslint-config': '^0.10.2' },
  python: { 'syntopica-codeality-py': '0.3.0' },
  dart: { codeality_lints: '0.1.0' },
  go: { 'codeality-go': '0.1.0' },
  rust: { 'cargo-baseline': '0.2.0' },
  swift: { 'codeality-swift': '0.1.0' },
}
const response = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
})
const fakeFetch = (handler) => {
  const calls = []
  const fetch = async (url, options) => {
    calls.push(url)
    return handler(url, options)
  }
  return { fetch, calls }
}

describe('createVersionLookup', () => {
  it('reads dist-tags.latest from the npm registry', async () => {
    const { fetch, calls } = fakeFetch(() =>
      response(200, { 'dist-tags': { latest: '0.11.0' } }),
    )
    const lookup = createVersionLookup({ offline: false, fetch, catalogs })
    expect(await lookup('npm', '@syntopica/eslint-config')).toEqual({
      version: '0.11.0',
      source: 'registry',
      status: 'ok',
    })
    expect(calls).toEqual([
      'https://registry.npmjs.org/@syntopica%2Feslint-config',
    ])
  })

  it('leaves out npm releases younger than the minimum age', async () => {
    const hoursAgo = (hours) =>
      new Date(Date.now() - hours * 3_600_000).toISOString()
    const { fetch } = fakeFetch(() =>
      response(200, {
        'dist-tags': { latest: '2.1.0' },
        time: {
          created: hoursAgo(900),
          '2.0.9': hoursAgo(90),
          '2.0.10': hoursAgo(30),
          '2.1.0-beta.1': hoursAgo(40),
          '2.1.0': hoursAgo(2),
          '3.0.0': hoursAgo(50),
        },
      }),
    )
    const lookup = createVersionLookup({ offline: false, fetch, catalogs })
    const version = async (age) => (await lookup('npm', 'knip', age)).version
    expect(await version(1440)).toBe('2.0.10')
    expect(await version(0)).toBe('2.1.0')
    expect(await version(60 * 2000)).toBe('2.1.0')
  })

  it('503 twice gives unknown with the catalog version', async () => {
    const { fetch, calls } = fakeFetch(() => response(503, {}))
    const lookup = createVersionLookup({ offline: false, fetch, catalogs })
    expect(await lookup('npm', '@syntopica/eslint-config')).toEqual({
      version: '0.10.2',
      source: 'catalog',
      status: 'unknown',
      reason: 'registry.npmjs.org answered HTTP 503',
    })
    expect(calls).toHaveLength(2)
  })

  it('offline never calls fetch', async () => {
    const { fetch, calls } = fakeFetch(() => response(200, {}))
    const lookup = createVersionLookup({ offline: true, fetch, catalogs })
    expect(await lookup('python', 'syntopica-codeality-py')).toEqual({
      version: '0.3.0',
      source: 'catalog',
      status: 'unknown',
      reason: 'offline',
    })
    expect(calls).toEqual([])
  })

  it('a second lookup of the same name fetches once', async () => {
    const { fetch, calls } = fakeFetch(() =>
      response(200, { latest: { version: '0.2.0' } }),
    )
    const lookup = createVersionLookup({ offline: false, fetch, catalogs })
    await lookup('dart', 'codeality_lints')
    expect((await lookup('dart', 'codeality_lints')).version).toBe('0.2.0')
    expect(calls).toEqual(['https://pub.dev/api/packages/codeality_lints'])
  })

  it('PyPI skips prereleases and fully yanked releases', async () => {
    const { fetch } = fakeFetch(() =>
      response(200, {
        releases: {
          '0.3.0': [{ yanked: false }],
          '0.4.0': [{ yanked: true }],
          '0.10.0': [{ yanked: false }],
          '2.0.0rc1': [{ yanked: false }],
          '0.11.0': [],
        },
      }),
    )
    const lookup = createVersionLookup({ offline: false, fetch, catalogs })
    expect((await lookup('python', 'syntopica-codeality-py')).version).toBe(
      '0.10.0',
    )
  })

  it('a registry that never answers gives unknown after the timeout', async () => {
    const fetch = (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')))
      })
    const lookup = createVersionLookup({
      offline: false,
      fetch,
      catalogs,
      timeoutMs: 20,
    })
    const started = Date.now()
    const result = await lookup('npm', '@syntopica/eslint-config')
    expect(result.status).toBe('unknown')
    expect(result.version).toBe('0.10.2')
    expect(Date.now() - started).toBeLessThan(1000)
  })

  it('after a registry stops answering, the rest of the run does not wait on it', async () => {
    let calls = 0
    const fetch = (_url, { signal }) => {
      calls += 1
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')))
      })
    }
    const lookup = createVersionLookup({
      offline: false,
      fetch,
      catalogs,
      timeoutMs: 20,
    })
    await lookup('npm', '@syntopica/eslint-config')
    const second = await lookup('npm', '@syntopica/tsconfig')
    expect(second.status).toBe('unknown')
    expect(second.reason).toMatch(/did not answer/)
    expect(calls).toBe(2)
  })

  it('a 404 for one package does not stop lookups of the others', async () => {
    const { fetch, calls } = fakeFetch((url) =>
      url.includes('tsconfig')
        ? response(200, { 'dist-tags': { latest: '0.5.0' } })
        : response(404, {}),
    )
    const lookup = createVersionLookup({ offline: false, fetch, catalogs })
    await lookup('npm', '@syntopica/eslint-config')
    expect((await lookup('npm', '@syntopica/tsconfig')).version).toBe('0.5.0')
    expect(calls.length).toBe(3)
  })

  it('reads the Go module proxy', async () => {
    const { fetch, calls } = fakeFetch(() =>
      response(200, { Version: 'v0.2.0' }),
    )
    const lookup = createVersionLookup({ offline: false, fetch, catalogs })
    expect(
      (
        await lookup(
          'go',
          'github.com/syntopica/codeality/packages/codeality-go',
        )
      ).version,
    ).toBe('0.2.0')
    expect(calls).toEqual([
      'https://proxy.golang.org/github.com/syntopica/codeality/packages/codeality-go/@latest',
    ])
  })

  it('reads cargo-baseline and codeality-swift from the repository tags, once', async () => {
    const execCalls = []
    const exec = async (command, args) => {
      execCalls.push([command, ...args].join(' '))
      return {
        stdout: [
          'aaa\trefs/tags/cargo-baseline-v0.2.0',
          'bbb\trefs/tags/cargo-baseline-v0.10.0',
          'ccc\trefs/tags/cargo-baseline-v0.11.0-rc.1',
          'ddd\trefs/tags/codeality-swift-v0.1.0^{}',
          'eee\trefs/tags/codeality-swift-v0.1.0',
        ].join('\n'),
      }
    }
    const lookup = createVersionLookup({
      offline: false,
      fetch: () => {
        throw new Error('no fetch for tags')
      },
      exec,
      catalogs,
    })
    expect((await lookup('rust', 'cargo-baseline')).version).toBe('0.10.0')
    expect((await lookup('swift', 'codeality-swift')).version).toBe('0.1.0')
    expect(execCalls).toEqual([
      'git ls-remote --tags https://github.com/syntopica/codeality',
    ])
  })
})
