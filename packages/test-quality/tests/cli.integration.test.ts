import { execFileSync, spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { auditProject } from '@tests/auditProject.js'
import { CLI_BIN } from '@tests/CLI_BIN.js'
import { fixturePath } from '@tests/fixturePath.js'

// What pnpm's bin shim exports: the package's own dependencies, vitest among
// them, become resolvable from any root.
const shimNodePath = fileURLToPath(new URL('../node_modules', import.meta.url))

// The real path: the inventory probe loads the fixture's own vitest config,
// and `measure` runs its vitest with the JSON reporter and the RSS sampler.
describe('codeality-test', () => {
  it('check finds the doubled include, the DOM-free file and the cold hook', () => {
    const { status, rules, observations } = auditProject('check')
    expect(status).toBe(1)
    expect(new Set(rules.map((f) => f.severity))).toEqual(new Set(['error']))
    expect(observations.map((o) => o.name)).toEqual([
      'dom-environment-candidates',
      'coverage-config',
      'hook-html-coverage',
      'hook-runs-full-gate',
      'hook-runs-coverage',
    ])
    expect(
      observations.find((entry) => entry.name === 'hook-html-coverage')
        ?.evidence,
    ).toEqual(
      expect.arrayContaining([
        'pre-push: dom (v8); vitest run --coverage',
        'pre-push: node (v8); vitest run --coverage',
      ]),
    )
    const byRule = Object.fromEntries(rules.map((f) => [f.rule, f.evidence]))
    // The root include reaches both projects, so both files run twice.
    expect(byRule['duplicate-file-run']).toEqual([
      expect.stringMatching(/src\/dom\.test\.mjs \(dom, node\)$/),
      expect.stringMatching(/src\/pure\.test\.mjs \(dom, node\)$/),
    ])
    // A source scan is a guess: reported, but only `measure` can fail on it.
    expect(byRule['dom-environment-unused']).toBeUndefined()
    expect(observations[0]?.evidence).toEqual([
      expect.stringMatching(/src\/pure\.test\.mjs$/),
    ])
    expect(byRule['uncached-hook-lint']).toEqual([
      'check:ci: eslint without --cache',
      'check:ci: prettier without --cache',
    ])
  }, 60_000)

  it("check reads each project's setup files and flags DOM imports under node", () => {
    const { status, rules } = auditProject(
      'check',
      [],
      fixturePath('node-dom-setup'),
    )
    expect(status).toBe(1)
    expect(rules).toEqual([
      expect.objectContaining({
        rule: 'node-project-dom-setup',
        evidence: [
          expect.stringMatching(
            /^node: .*src\/setup\.mjs imports @testing-library\/jest-dom\/vitest$/,
          ),
        ],
      }),
    ])
  }, 60_000)

  // consumer-ba, 2026-12-15: a turbo root with vitest only in apps/*. Under the
  // pnpm shim, check audited the shim's own vitest with a default config.
  it('check names --project at a root that has no vitest of its own', () => {
    const root = mkdtempSync(join(tmpdir(), 'codeality-test-no-vitest-'))
    try {
      // `--project dir/.` as a shell completes it: the message names the
      // resolved directory, not the argument.
      const { status, rules } = auditProject('check', [], `${root}/.`, {
        ...process.env,
        NODE_PATH: shimNodePath,
      })
      expect(status).toBe(1)
      expect(rules).toEqual([
        expect.objectContaining({
          rule: 'inventory-unavailable',
          message: expect.stringContaining('--project') as string,
        }),
      ])
      expect(rules[0]?.message).toContain(
        `vitest is not installed in ${root} or above it`,
      )
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  }, 60_000)

  it('check says why the inventory failed', () => {
    const { status, rules } = auditProject(
      'check',
      [],
      fixturePath('broken-config'),
    )
    expect(status).toBe(1)
    expect(rules).toEqual([
      expect.objectContaining({
        rule: 'inventory-unavailable',
        evidence: expect.arrayContaining([
          expect.stringContaining('broken-config fixture refuses to load'),
        ]) as string[],
      }),
    ])
  }, 60_000)

  it('affected gives the same plan through a symlink', () => {
    const base = realpathSync(
      mkdtempSync(join(tmpdir(), 'codeality-test-link-')),
    )
    try {
      const real = join(base, 'real')
      const link = join(base, 'link')
      mkdirSync(join(real, 'src'), { recursive: true })
      writeFileSync(join(real, 'src', 'setup.js'), 'export {}\n')
      symlinkSync(real, link)
      const git = (...args: string[]) =>
        execFileSync(
          'git',
          ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args],
          { cwd: real },
        )
      git('init', '-q')
      git('add', '-A')
      git('commit', '-qm', 'init')
      rmSync(join(real, 'src', 'setup.js'))
      const plan = (root: string) =>
        spawnSync('node', [CLI_BIN, '--project', root, 'affected', '--plan'], {
          encoding: 'utf8',
        }).stdout
      expect(plan(link)).toBe(plan(real))
      expect(plan(link)).toContain('src/setup.js was deleted')
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  }, 60_000)
})
