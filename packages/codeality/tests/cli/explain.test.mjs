import { readdir, readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

import { explainCheck } from '../../src/cli/explainCheck.mjs'
import { checksFor } from '../../src/doctor/registry.mjs'
import { runBin } from './runBin.mjs'

const ECOSYSTEMS = ['npm', 'python', 'dart', 'go', 'swift', 'rust', 'repo']

describe('explain', () => {
  it('every check doctor runs has a description', () => {
    for (const ecosystem of ECOSYSTEMS) {
      for (const check of checksFor(ecosystem)) {
        expect(check.description, `${ecosystem} ${check.id}`).toMatch(/\w{3}/)
      }
    }
  })

  it('says which checks install can close', () => {
    expect(explainCheck('npm:lockfile')).toContain(
      '  install: `codeality install` plans the fix for this check',
    )
    expect(explainCheck('eslint:presets')).not.toContain('install:')
  })

  it('explains a check by its id, a legacy finding id or a gate id', () => {
    expect(explainCheck('ci:gates')).toMatch(/^ci:gates \(npm, project\)\n/)
    expect(explainCheck('ci:gates')).toMatch(/requires: ci:trigger/)
    expect(explainCheck('lint-flag')).toMatch(/^npm:lint-flag /)
    expect(explainCheck('gate:knip')).toMatch(/^ci:gates /)
    expect(explainCheck('action-pin:actions/checkout@v4')).toMatch(
      /^workflow:pins /,
    )
    expect(explainCheck('tool:freshness')).toMatch(
      /python, dart, go, swift, rust/,
    )
    expect(explainCheck('nope')).toBeNull()
  })

  // Read from the source, so a new finding id cannot miss `explain`.
  it('explains every id the checks can emit', async () => {
    const src = new URL('../../src/', import.meta.url)
    const holes = {
      prefix: ['dart', 'go', 'swift'],
      ecosystem: ['npm', 'python', 'dart', 'go', 'swift', 'rust'],
    }
    const ids = new Set()
    for (const name of await readdir(src, { recursive: true })) {
      // gates.mjs lists gate ids, which are printed as `gate:<id>`.
      if (!name.endsWith('.mjs') || name.endsWith('gates.mjs')) continue
      const text = await readFile(new URL(name, src), 'utf8')
      for (const [, , id] of text.matchAll(
        /(?:^\s*|\{ )id: (['`])([^'`]+)\1/gm,
      )) {
        const [, hole] = /\$\{([\w.]+)\}/.exec(id) ?? []
        for (const value of holes[hole] ?? ['x']) {
          ids.add(id.replace(/\$\{[\w.]+\}/, value))
        }
      }
    }
    expect(ids.size).toBeGreaterThan(50)
    // npm and Rust have no conformance runner.
    const unused = ['npm:conformance', 'rust:conformance']
    const unknown = [...ids].filter(
      (id) => !unused.includes(id) && !explainCheck(id),
    )
    expect(unknown).toEqual([])
    expect(explainCheck('migration:some-record')).toMatch(/^migration /)
  })

  it('the binary prints it, and an unknown id exits 2', async () => {
    const hooks = await runBin(['explain', 'hooks'])
    expect(hooks.code).toBe(0)
    expect(hooks.stdout).toMatch(/^hooks \(repo, repository\)/)
    const unknown = await runBin(['explain', 'nope'])
    expect(unknown.code).toBe(2)
    expect(unknown.stderr).toMatch(/unknown check nope/)
  })
})
