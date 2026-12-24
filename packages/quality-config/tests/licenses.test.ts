import { mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { createCruiseFixture } from './createCruiseFixture'
import { runBin } from './runBin'

type Manifest = Record<string, unknown>

const roots: string[] = []
afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

/** A project tree given as manifests by directory, and links by path. */
const licenses = (
  manifests: Record<string, Manifest>,
  options: {
    links?: Record<string, string>
    allowlist?: unknown
    cwd?: string
  } = {},
) => {
  const root = createCruiseFixture({
    ...Object.fromEntries(
      Object.entries(manifests).map(([dir, manifest]) => [
        join(dir, 'package.json'),
        JSON.stringify(manifest),
      ]),
    ),
    ...(options.allowlist === undefined
      ? {}
      : { '.baseline-licenses.json': JSON.stringify(options.allowlist) }),
  })
  roots.push(root)
  for (const [path, target] of Object.entries(options.links ?? {})) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    symlinkSync(join(root, target), join(root, path), 'dir')
  }
  return runBin('baseline-licenses', join(root, options.cwd ?? '.'))
}

const GPL = 'GPL-3.0-only'

describe('baseline-licenses', () => {
  it('judges every installed version of a name', () => {
    const run = licenses({
      '.': { dependencies: { a: '1', b: '1' } },
      'node_modules/a': { name: 'a', license: 'MIT' },
      'node_modules/b': { name: 'b', license: 'MIT', dependencies: { a: '2' } },
      'node_modules/b/node_modules/a': { name: 'a', license: GPL },
    })
    expect(run.status).toBe(1)
    expect(run.stderr).toContain(`${GPL} a\n         reached via b > a`)
    expect(run.stdout).toContain('3 production dependencies, 1 unreviewed')
  })

  it('judges an installed optional dependency and skips an absent one', () => {
    const run = licenses({
      '.': { optionalDependencies: { native: '1', other: '1' } },
      'node_modules/native': { name: 'native', license: GPL },
    })
    expect(run.status).toBe(1)
    expect(run.stderr).toContain(`${GPL} native`)
    expect(run.stderr).not.toContain('other')
  })

  it('fails on a dependency that is not installed, by name', () => {
    const run = licenses({ '.': { dependencies: { gone: '1' } } })
    expect(run.status).toBe(1)
    expect(run.stderr).toContain('not installed gone')
    expect(run.stderr).toContain('Install the dependencies first')
  })

  it('stops with exit 2 when the project has no manifest', () => {
    const run = licenses({ other: {} })
    expect(run.status).toBe(2)
    expect(run.stderr).toContain('package.json')
  })

  it('says that a package declares no licence', () => {
    const run = licenses({
      '.': { dependencies: { a: '1' } },
      'node_modules/a': { name: 'a' },
    })
    expect(run.status).toBe(1)
    expect(run.stderr).toContain('no licence a')
    expect(run.stderr).not.toContain('undefined')
  })

  it('walks a private workspace package without judging it, cycles included', () => {
    const run = licenses(
      {
        '.': { name: 'root' },
        'packages/app': { name: 'app', dependencies: { own: 'workspace:*' } },
        'packages/own': {
          name: 'own',
          private: true,
          dependencies: { app: 'workspace:*', a: '1' },
        },
        'node_modules/a': { name: 'a', license: GPL },
      },
      {
        cwd: 'packages/app',
        links: {
          'packages/app/node_modules/own': 'packages/own',
          'packages/own/node_modules/app': 'packages/app',
        },
      },
    )
    expect(run.status).toBe(1)
    expect(run.stderr).toContain('reached via own > a')
    expect(run.stdout).toContain('2 production dependencies, 1 unreviewed')
  })

  it.each([
    ['9999-12-31', 0],
    ['2000-01-01', 1],
    ['never', 2],
    ['30-06-2027', 2],
    ['2026-6-1', 2],
    ['2027-02-30', 2],
    ['January 1, 2025', 2],
    [20250101, 2],
  ])('a waiver that expires %j exits %i', (expires, status) => {
    const run = licenses(
      {
        '.': { dependencies: { a: '1' } },
        'node_modules/a': { name: 'a', license: GPL },
      },
      { allowlist: { a: { reason: 'Reviewed', expires } } },
    )
    expect(run.status, run.stderr).toBe(status)
    if (status === 2) {
      expect(run.stderr).toContain('allowlist entry a')
      expect(run.stderr).toContain('YYYY-MM-DD')
    }
  })
})
