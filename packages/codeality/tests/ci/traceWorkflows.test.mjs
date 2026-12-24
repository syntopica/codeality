import { describe, expect, it } from 'vitest'

import { automaticTriggers } from '../../src/ci/automaticTriggers.mjs'
import { parseWorkflow } from '../../src/ci/parseWorkflow.mjs'
import { traceWorkflows } from '../../src/ci/traceWorkflows.mjs'

const parse = (name, text) => parseWorkflow({ name, text })

describe('automaticTriggers', () => {
  it('reads string, list and map forms and keeps only automatic events', () => {
    expect(automaticTriggers('push')).toEqual(['push'])
    expect(automaticTriggers(['push', 'pull_request'])).toEqual([
      'push',
      'pull_request',
    ])
    expect(
      automaticTriggers({
        workflow_dispatch: null,
        schedule: [{ cron: '0 0 * * *' }],
      }),
    ).toEqual(['schedule'])
    expect(automaticTriggers({ workflow_dispatch: {} })).toEqual([])
  })
})

describe('traceWorkflows', () => {
  it('follows pnpm --dir and the path the repository is checked out to', () => {
    const workflow = parse(
      'ci.yml',
      `on: [push]
jobs:
  verify:
    steps:
      - uses: actions/checkout@v4
        with: { path: clips }
      - uses: actions/checkout@v4
        with: { repository: o/brain, path: brain }
      - run: pnpm --dir clips run check:ci
      - run: pnpm -C clips/web lint
      - run: pnpm --dir brain test
      - run: pnpm --dir clips lint && pnpm test
`,
    )
    expect(
      traceWorkflows([workflow]).commands.map(({ text, workingDirectory }) => [
        text,
        workingDirectory,
      ]),
    ).toEqual([
      ['pnpm run check:ci', null],
      ['pnpm lint', 'web'],
      ['pnpm test', 'brain'],
      ['pnpm --dir clips lint && pnpm test', null],
    ])
  })

  it('records each run step with its line, trigger and enforcement', () => {
    const workflow = parse(
      'ci.yml',
      `on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: apps/web
    steps:
      - uses: actions/checkout@v4
      - run: pnpm check:ci || true
      - run: pnpm lint
        continue-on-error: true
      - run: pnpm test
`,
    )
    expect(traceWorkflows([workflow]).commands).toEqual([
      {
        text: 'pnpm check:ci || true',
        workflow: 'ci.yml',
        job: 'verify',
        step: 1,
        line: 10,
        workingDirectory: 'apps/web',
        automatic: true,
        enforcing: false,
      },
      {
        text: 'pnpm lint',
        workflow: 'ci.yml',
        job: 'verify',
        step: 2,
        line: 11,
        workingDirectory: 'apps/web',
        automatic: true,
        enforcing: false,
      },
      {
        text: 'pnpm test',
        workflow: 'ci.yml',
        job: 'verify',
        step: 3,
        line: 13,
        workingDirectory: 'apps/web',
        automatic: true,
        enforcing: true,
      },
    ])
  })

  it('a reusable workflow called on push is automatic through its caller', () => {
    const caller = parse(
      'ci.yml',
      `on:
  push:
jobs:
  quality:
    uses: ./.github/workflows/quality.yml
`,
    )
    const called = parse(
      'quality.yml',
      `on:
  workflow_call:
jobs:
  gates:
    runs-on: ubuntu-latest
    steps:
      - run: pnpm knip
`,
    )
    const [command] = traceWorkflows([caller, called]).commands
    expect(command).toMatchObject({
      text: 'pnpm knip',
      workflow: 'quality.yml',
      automatic: true,
      enforcing: true,
    })
  })

  it('splits a step where only some lines can fail', () => {
    const workflow = parse(
      'ci.yml',
      `on: push
jobs:
  verify:
    steps:
      - run: |
          pnpm lint || true
          pnpm build &&
            pnpm test
`,
    )
    expect(
      traceWorkflows([workflow]).commands.map(({ text, enforcing }) => [
        text,
        enforcing,
      ]),
    ).toEqual([
      ['pnpm build && pnpm test', true],
      ['pnpm lint || true', false],
    ])
  })

  it('leaves out what never runs', () => {
    const workflow = parse(
      'ci.yml',
      `on: push
jobs:
  off:
    if: false
    steps:
      - run: pnpm lint
  caller:
    if: \${{ false }}
    uses: ./.github/workflows/called.yml
  verify:
    steps:
      - run: pnpm knip
        if: \${{ false }}
      - run: |
          # pnpm dupes
          echo "run pnpm format:check" && pnpm test # not pnpm build
`,
    )
    const called = parse(
      'called.yml',
      `on: workflow_call
jobs:
  gates:
    steps:
      - run: pnpm audit
`,
    )
    const { commands } = traceWorkflows([workflow, called])
    expect(commands.map(({ text, automatic }) => [text, automatic])).toEqual([
      ['&& pnpm test', true],
      ['pnpm audit', false],
    ])
  })

  it('a manual-only workflow is not automatic', () => {
    const workflow = parse(
      'security.yml',
      `on: workflow_dispatch
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - run: gitleaks detect
`,
    )
    expect(traceWorkflows([workflow]).commands[0].automatic).toBe(false)
  })
})
