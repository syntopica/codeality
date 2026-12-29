import { describe, expect, it } from 'vitest'

import { parseWorkflow } from '../../src/ci/parseWorkflow.mjs'
import { recursivePnpmSteps } from '../../src/ci/recursivePnpmSteps.mjs'
import { traceWorkflows } from '../../src/ci/traceWorkflows.mjs'
import { ciEntrypoints } from '../../src/conformance/ciEntrypoints.mjs'
import { expandScripts } from '../../src/conformance/expandScripts.mjs'

const scripts = { 'check:ci': 'eslint .', lint: 'eslint .', web: 'next dev' }
const entries = (text) => ciEntrypoints([{ name: 'ci.yml', text }], scripts)

describe('package manager flags before a script name', () => {
  it.each([
    ['pnpm -s run check:ci', 'check:ci'],
    ['pnpm --silent check:ci', 'check:ci'],
    ['npm run --if-present lint', 'lint'],
    ['pnpm --reporter silent lint', 'lint'],
  ])('%s reaches %s', (command, name) => {
    expect(entries(command)).toEqual([name])
    const all = { ...scripts, ci: command }
    expect(expandScripts(all, ['ci']).names).toContain(name)
  })

  it.each([
    'pnpm --filter web lint',
    'pnpm -C web lint',
    'pnpm --dir web lint',
  ])('%s is not the root script, nor is the value of the flag', (command) => {
    expect(entries(command)).toEqual([])
  })

  it('reads the directory and the recursion after -s', () => {
    const ci = traceWorkflows([
      parseWorkflow({
        name: 'ci.yml',
        text: 'on: push\njobs:\n  ci:\n    steps:\n      - run: pnpm -s -C web lint\n      - run: pnpm -s -r lint\n',
      }),
    ])
    expect(ci.commands[0].workingDirectory).toBe('web')
    const steps = recursivePnpmSteps({
      ci,
      project: { path: 'web' },
      npm: { scripts, runners: {} },
    })
    expect(steps.map(({ names }) => [...names])).toEqual([['lint']])
  })
})
