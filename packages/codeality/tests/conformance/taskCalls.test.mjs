import { describe, expect, it } from 'vitest'

import { ciEntrypoints } from '../../src/conformance/ciEntrypoints.mjs'
import { expandScripts } from '../../src/conformance/expandScripts.mjs'
import { memberScripts } from '../../src/conformance/memberScripts.mjs'

const member = { lint: 'eslint .', test: 'vitest run' }

// What CI reaches from a step: its root scripts and its members' ones.
const reached = (command, scripts = {}) => {
  const entries = ciEntrypoints([{ name: 'ci.yml', text: command }], scripts)
  const { names, text } = expandScripts(scripts, entries)
  return new Set([
    ...names,
    ...memberScripts(`${command}\n${text}`, [member, member]),
  ])
}

describe('task-runner forms in CI', () => {
  it.each([
    'pnpm turbo run lint type-check test knip',
    'turbo lint test',
    'turbo run --filter=web lint test',
    'turbo run --filter web lint test',
    'nx run-many -t lint test',
    'nx run-many --targets=lint,test',
    'npm run lint --workspaces && npm test -ws',
    'yarn workspaces foreach -A run lint && yarn workspaces run test',
  ])('%s reaches the member scripts', (command) => {
    expect([...reached(command)]).toEqual(
      expect.arrayContaining(['lint', 'test']),
    )
  })

  it('keeps out a target that no member defines', () => {
    expect(reached('turbo run knip').has('knip')).toBe(false)
  })

  it('does not read an installed package as a task', () => {
    expect(reached('pnpm add -D turbo lint').has('lint')).toBe(false)
  })

  it.each([
    'run-s lint:fast type-check lint test',
    'run-p "lint:*" type-check lint test',
    'npm-run-all --parallel lint:fast type-check lint test',
    'concurrently "npm:lint:*" "npm:type-check" "pnpm:lint" "pnpm test"',
  ])('%s follows the scripts it names', (command) => {
    const scripts = {
      check: command,
      'lint:fast': 'oxlint',
      'type-check': 'tsc --noEmit',
      lint: 'eslint .',
      test: 'vitest run',
    }
    expect([...expandScripts(scripts, ['check']).names].sort()).toEqual(
      Object.keys(scripts).sort(),
    )
  })
})
