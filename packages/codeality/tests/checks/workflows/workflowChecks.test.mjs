import { describe, expect, it } from 'vitest'

import { actionPinsCheck } from '../../../src/checks/workflows/actionPinsCheck.mjs'
import { actionUpdaterCheck } from '../../../src/checks/workflows/actionUpdaterCheck.mjs'
import { pnpmVersionCheck } from '../../../src/checks/workflows/pnpmVersionCheck.mjs'
import { workflowPermissionsCheck } from '../../../src/checks/workflows/workflowPermissionsCheck.mjs'
import { briefFindings } from '../briefFindings.mjs'
import { projectCtx } from '../projectCtx.mjs'

const run = async (check, files) => check.inspect(await projectCtx(files))
const SHA = 'a'.repeat(40)
const CI = '.github/workflows/ci.yml'
const uses = (ref) =>
  `on: push\njobs:\n  ci:\n    steps:\n      - uses: ${ref}\n`

it('every workflow check runs without an adopted baseline', () => {
  for (const check of [
    actionPinsCheck,
    actionUpdaterCheck,
    pnpmVersionCheck,
    workflowPermissionsCheck,
  ]) {
    expect(check.applies({ adopted: false })).toBe(true)
  }
})

describe('workflow:pins', () => {
  it('names each unpinned action once, with every line that uses it', async () => {
    const findings = await run(actionPinsCheck, {
      [CI]: uses('actions/checkout@v4'),
      '.github/workflows/b.yml': `${uses('"actions/checkout@v4"')}\n      - uses: a/b@${SHA} # v1\n      - uses: ./local\n`,
    })
    expect(findings).toMatchObject([
      {
        id: 'action-pin:actions/checkout@v4',
        level: 'error',
        evidence: [
          { path: '.github/workflows/b.yml', line: 5 },
          { path: CI, line: 5 },
        ],
      },
    ])
  })

  it('reads flow mappings, quoted keys and reusable workflows', async () => {
    const findings = await run(actionPinsCheck, {
      [CI]: `jobs:\n  a:\n    steps:\n      - { name: x, uses: a/flow@v1 }\n      - "uses": a/quoted@v1\n      - run: |\n          uses: a/text@v1\n  b:\n    uses: a/b/.github/workflows/x.yml@v1\n`,
    })
    expect(
      findings.map(({ data, evidence }) => [data.ref, evidence[0].line]),
    ).toEqual([
      ['a/flow@v1', 4],
      ['a/quoted@v1', 5],
      ['a/b/.github/workflows/x.yml@v1', 9],
    ])
  })

  it('reads a workflow that is not valid YAML as text', async () => {
    const findings = await run(actionPinsCheck, {
      [CI]: `${uses('a/b@v1')}  broken: [\n`,
    })
    expect(findings).toMatchObject([
      { id: 'action-pin:a/b@v1', evidence: [{ line: 5 }] },
    ])
  })

  it('is silent without workflows', async () => {
    expect(await run(actionPinsCheck, { 'README.md': '' })).toEqual([])
  })
})

describe('workflow:permissions', () => {
  it.each([
    ['none', uses('a/b@v1'), ['ci.yml warn']],
    [
      'only in a job',
      'jobs:\n  ci:\n    permissions: {}\n    steps: []\n',
      ['ci.yml warn'],
    ],
    ['a block', `permissions:\n  contents: read\n${uses('a/b@v1')}`, []],
    ['an empty block', `permissions: {}\n${uses('a/b@v1')}`, []],
    ['write-all', `permissions: write-all\n${uses('a/b@v1')}`, ['ci.yml warn']],
    [
      'a write scope that a second job inherits',
      'permissions: { contents: write }\njobs:\n  a: { steps: [] }\n  b: { permissions: {}, steps: [] }\n',
      ['ci.yml warn'],
    ],
    [
      'a write scope with one job',
      `permissions: { contents: write }\n${uses('a/b@v1')}`,
      [],
    ],
    ['invalid YAML', 'jobs: [\n', ['ci.yml warn:unknown']],
  ])('%s', async (_name, text, expected) => {
    expect(
      briefFindings(await run(workflowPermissionsCheck, { [CI]: text })),
    ).toEqual(expected)
  })
})

describe('workflow:updater', () => {
  const pinned = { [CI]: uses(`actions/checkout@${SHA}`) }
  const entry = (ecosystem) =>
    `version: 2\nupdates:\n  - package-ecosystem: ${ecosystem}\n`
  it.each([
    ['no updater', pinned, 1],
    ['Renovate', { ...pinned, 'renovate.json': '{}' }, 0],
    [
      'Dependabot for actions',
      { ...pinned, '.github/dependabot.yml': entry('github-actions') },
      0,
    ],
    [
      'Dependabot for npm only',
      { ...pinned, '.github/dependabot.yaml': entry('npm') },
      1,
    ],
    ['no remote action', { [CI]: uses('./local') }, 0],
  ])('%s', async (_name, files, count) => {
    expect(await run(actionUpdaterCheck, files)).toHaveLength(count)
  })
})

describe('workflow:pnpm-version', () => {
  const setup = (input) =>
    `${uses('pnpm/action-setup@v4')}        with:\n          ${input}\n`
  const manifest = (packageManager) => JSON.stringify({ packageManager })
  it('reports the line of a version that is not the declared one', async () => {
    const [finding] = await run(pnpmVersionCheck, {
      [CI]: setup('version: 10'),
      'package.json': manifest('pnpm@10.0.0+sha512.abc'),
    })
    expect(finding).toMatchObject({
      subject: 'ci.yml:ci',
      level: 'error',
      evidence: [{ path: CI, line: 7 }],
      detail: expect.stringContaining('Remove `version`'),
    })
  })

  it.each([
    ['the same version', 'version: 10.0.0', manifest('pnpm@10.0.0+sha512.a')],
    ['no version', 'run_install: false', manifest('pnpm@10.0.0')],
    ['no packageManager', 'version: 10', '{}'],
    ['another manager', 'version: 10', manifest('yarn@4.0.0')],
    ['an expression', 'version: ${{ matrix.pnpm }}', manifest('pnpm@10.0.0')],
    [
      'a manifest elsewhere without one',
      'version: 10\n          package_json_file: web/package.json',
      manifest('pnpm@10.0.0'),
    ],
  ])('is silent with %s', async (_name, input, packageJson) => {
    expect(
      await run(pnpmVersionCheck, {
        [CI]: setup(input),
        'package.json': packageJson,
      }),
    ).toEqual([])
  })
})
