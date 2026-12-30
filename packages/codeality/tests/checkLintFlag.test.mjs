import { describe, expect, it } from 'vitest'

import { checkLintFlag } from '../src/conformance/checkLintFlag.mjs'

describe('checkLintFlag', () => {
  it('passes a lint script that fails on warnings', () => {
    expect(
      checkLintFlag({ scripts: { lint: 'eslint src --max-warnings 0' } }),
    ).toEqual([])
  })

  it('accepts the flag in --max-warnings=0 form', () => {
    expect(
      checkLintFlag({ scripts: { lint: 'eslint . --max-warnings=0' } }),
    ).toEqual([])
  })

  it('reports a missing flag and offers to append it', () => {
    const [finding] = checkLintFlag({ scripts: { lint: 'eslint src' } })
    expect(finding.id).toBe('lint-flag')
    expect(finding.level).toBe('error')
    expect(finding.fix).toEqual({
      kind: 'set-script',
      name: 'lint',
      value: 'eslint src --max-warnings 0',
    })
  })

  it('adds the flag to the eslint command of a chain', () => {
    const fixed = (lint) => checkLintFlag({ scripts: { lint } })[0].fix?.value
    expect(fixed('eslint . && prettier --check .')).toBe(
      'eslint . --max-warnings 0 && prettier --check .',
    )
    expect(fixed('tsc; eslint "a&&b" 2>&1')).toBe(
      'tsc; eslint "a&&b" 2>&1 --max-warnings 0',
    )
    expect(fixed('eslint src && eslint tests')).toBeUndefined()
    expect(fixed('pnpm run a && pnpm run b')).toBeUndefined()
    expect(fixed('(cd app && eslint .) && tsc')).toBeUndefined()
    expect(fixed('run-s lint:eslint lint:css')).toBeUndefined()
    expect(fixed('npm run lint:eslint && tsc')).toBeUndefined()
    expect(fixed('npm run lint:eslint --')).toBe(
      'npm run lint:eslint -- --max-warnings 0',
    )
    expect(fixed('pnpm run lint:eslint')).toBe(
      'pnpm run lint:eslint --max-warnings 0',
    )
  })

  // The estate had exactly one of these: a budget frozen at the day's warning
  // count, which reads as configured and can only ever be raised.
  it('reports a numeric budget separately and rewrites it to zero', () => {
    const [finding] = checkLintFlag({
      scripts: { lint: 'eslint . --max-warnings 399' },
    })
    expect(finding.message).toContain('399')
    expect(finding.fix.value).toBe('eslint . --max-warnings 0')
  })

  it('does not mistake a 0 budget for a numeric one', () => {
    expect(
      checkLintFlag({ scripts: { lint: 'eslint . --max-warnings 0' } }),
    ).toEqual([])
  })

  // A monorepo root carries the flag in each workspace, not here. Reporting it
  // would be a false positive on every repo that fans out.
  it('does not judge a delegating script', () => {
    const [finding] = checkLintFlag({ scripts: { lint: 'turbo run lint' } })
    expect(finding.level).toBe('info')
  })

  it('judges the flag on the eslint command of a chain', () => {
    const [finding] = checkLintFlag({
      scripts: { lint: 'eslint . && stylelint "**/*.css" --max-warnings 0' },
    })
    expect(finding.message).toContain('missing')
    expect(finding.fix.value).toBe(
      'eslint . --max-warnings 0 && stylelint "**/*.css" --max-warnings 0',
    )
    expect(
      checkLintFlag({
        scripts: { lint: 'eslint . --max-warnings 0 && x --max-warnings 9' },
      }),
    ).toEqual([])
    expect(
      checkLintFlag({
        scripts: { lint: 'turbo run lint && eslint scripts' },
      })[0].level,
    ).toBe('error')
    expect(
      checkLintFlag({ scripts: { lint: 'turbo run lint eslint' } })[0].level,
    ).toBe('info')
  })

  it.each([
    'npm run lint --workspaces',
    'npm run lint -ws --if-present',
    'yarn workspaces foreach -A run lint',
  ])('does not judge %s', (lint) => {
    const [finding] = checkLintFlag({ scripts: { lint } })
    expect(finding.level).toBe('info')
  })

  it('reports a project with no lint script at all', () => {
    const [finding] = checkLintFlag({ scripts: {} })
    expect(finding.id).toBe('lint-script')
    expect(finding.level).toBe('error')
  })
})
