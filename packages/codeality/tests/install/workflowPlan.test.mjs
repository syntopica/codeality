import { mkdtemp, readFile, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { needsOnlyReadToken } from '../../src/ci/needsOnlyReadToken.mjs'
import { applyPlan } from '../../src/install/applyPlan.mjs'
import { pinAction } from '../../src/install/pinAction.mjs'
import { planRepository } from '../../src/install/planRepository.mjs'
import { DEPENDABOT_CONFIG } from '../../src/scaffold/dependabotConfig.mjs'
import { gitRepo } from '../gitRepo.mjs'

const CI = '.github/workflows/ci.yml'
const COMMITS = {
  'actions/checkout@v4': ['v4.3.1', 'a'.repeat(40)],
  'actions/cache@v4': ['v4.2.0', 'b'.repeat(40)],
}
const lookup = async (_ecosystem, name) => {
  const [version, commit] = COMMITS[name] ?? []
  return version
    ? { version, commit, source: 'registry', status: 'ok' }
    : { version: null, source: 'catalog', status: 'unknown', reason: 'offline' }
}
const HAND_WRITTEN = `name: CI
on:
  push: { branches: [main] }   # odd spacing stays

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Cache
        uses: 'actions/cache/restore@v4' # v4 keep warm
        with: { path: .cache, key: "k" }
      - run: make test
`
const PINNED = `name: CI
on:
  push: { branches: [main] }   # odd spacing stays

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@${'a'.repeat(40)} # v4.3.1
      - name: Cache
        uses: 'actions/cache/restore@${'b'.repeat(40)}' # v4.2.0 keep warm
        with: { path: .cache, key: "k" }
      - run: make test
`
const repository = async (files) => {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-workflows-')))
  const root = await gitRepo(join(base, 'app'), files)
  return { root, name: 'app' }
}
const settings = { catalogs: {}, today: '2026-12-23', lookup }
const manualOf = (plan) => plan.manual.map(({ check }) => check).sort()

describe('install on hand-written workflows', () => {
  it('pins, limits the token and adds the updater, and nothing else', async () => {
    const repo = await repository({ [CI]: HAND_WRITTEN })
    const { plan } = await planRepository(repo, settings)
    expect(plan.manual).toEqual([])
    expect((await applyPlan(repo.root, plan, {})).status).toBe('applied')
    expect(await readFile(join(repo.root, CI), 'utf8')).toBe(PINNED)
    expect(
      await readFile(join(repo.root, '.github/dependabot.yml'), 'utf8'),
    ).toBe(DEPENDABOT_CONFIG)
    const again = await planRepository(repo, settings)
    expect([again.plan.files, again.plan.manual]).toEqual([[], []])
  })

  it('leaves a branch, an unread release and a token user to a person', async () => {
    const repo = await repository({
      [CI]: `jobs:\n  release:\n    steps:\n      - uses: actions/checkout@main\n      - uses: other/action@v1\n      - run: git push\n`,
      '.github/dependabot.yml':
        'version: 2\nupdates:\n  - package-ecosystem: npm\n',
    })
    const { plan } = await planRepository(repo, settings)
    expect(plan.files).toEqual([])
    expect(manualOf(plan)).toEqual([
      'action-pin:actions/checkout@main',
      'action-pin:other/action@v1',
      'workflow:permissions',
      'workflow:updater',
    ])
  })

  it('leaves a reference it cannot rewrite and an existing block', async () => {
    const repo = await repository({
      [CI]: `permissions: write-all\njobs:\n  a:\n    steps:\n      - { uses: actions/checkout@v4 }\n`,
      'renovate.json': '{ "minimumReleaseAge": "3 days" }',
    })
    const { plan } = await planRepository(repo, settings)
    expect(plan.files).toEqual([])
    expect(manualOf(plan)).toEqual([
      'action-pin:actions/checkout@v4',
      'workflow:permissions',
    ])
  })

  it('adds no Dependabot file beside Renovate', async () => {
    const repo = await repository({
      [CI]: HAND_WRITTEN,
      'renovate.json': '{ "minimumReleaseAge": "3 days" }',
    })
    const { plan } = await planRepository(repo, settings)
    expect(plan.files.map(({ path }) => path)).toEqual([CI])
  })
})

describe('pinAction', () => {
  const edit = { from: 'a/b@v4', commit: 'c'.repeat(40), version: 'v5.0.0' }
  it('does not touch a longer tag, another action or CRLF line ends', () => {
    const text = '- uses: a/b@v4.1\r\n- uses: x/a/b@v4\r\n- uses: a/b@v4\r\n'
    expect(pinAction(text, edit)).toBe(
      `- uses: a/b@v4.1\r\n- uses: x/a/b@v4\r\n- uses: a/b@${'c'.repeat(40)} # v5.0.0\r\n`,
    )
  })
})

describe('needsOnlyReadToken', () => {
  const job = (body, top = '') =>
    needsOnlyReadToken({
      name: 'ci.yml',
      text: `${top}jobs:\n  a:\n    ${body}\n`,
    })
  it.each([
    ['a known action', 'steps: [{ uses: actions/setup-node@v7 }]', '', true],
    ['an unknown action', 'steps: [{ uses: some/deploy@v1 }]', '', false],
    ['a local action', 'steps: [{ uses: ./deploy }]', '', false],
    ['a reusable workflow', 'uses: a/b/.github/workflows/x.yml@v1', '', false],
    ['gh', 'steps: [{ run: gh release create }]', '', false],
    [
      'a token for every job',
      'steps: [{ run: make }]',
      'env: { T: "${{ github.token }}" }\n',
      false,
    ],
    [
      'its own permissions',
      'permissions: { contents: write }\n    steps: [{ run: git push }]',
      '',
      true,
    ],
  ])('%s', (_name, body, top, expected) => {
    expect(job(body, top)).toBe(expected)
  })
})
