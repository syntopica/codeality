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

  it('the binary prints it, and an unknown id exits 2', async () => {
    const hooks = await runBin(['explain', 'hooks'])
    expect(hooks.code).toBe(0)
    expect(hooks.stdout).toMatch(/^hooks \(repo, repository\)/)
    const unknown = await runBin(['explain', 'nope'])
    expect(unknown.code).toBe(2)
    expect(unknown.stderr).toMatch(/unknown check nope/)
  })
})
