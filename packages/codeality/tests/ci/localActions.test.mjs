import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { parseWorkflow } from '../../src/ci/parseWorkflow.mjs'
import { traceWorkflows } from '../../src/ci/traceWorkflows.mjs'
import { readLocalActions } from '../../src/conformance/readLocalActions.mjs'

const roots = []
afterAll(() =>
  Promise.all(roots.map((root) => rm(root, { recursive: true, force: true }))),
)

const action = (...steps) =>
  `runs:\n  using: composite\n  steps:\n${steps.map((step) => `    - ${step}\n`).join('')}`

const trace = async (steps, files) => {
  const root = await mkdtemp(join(tmpdir(), 'codeality-actions-'))
  roots.push(root)
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), text)
  }
  const workflows = [
    {
      name: 'ci.yml',
      text: `on: push\njobs:\n  ci:\n    steps:\n${steps}`,
    },
  ]
  const actions = await readLocalActions(root, workflows)
  return traceWorkflows(
    workflows.map((workflow) => parseWorkflow(workflow)),
    actions.map((each) => parseWorkflow(each)),
  ).commands.map(({ text, line, enforcing }) => ({ text, line, enforcing }))
}

describe('local composite actions', () => {
  it('follows ten nested actions, as GitHub does, and no more', async () => {
    const files = Object.fromEntries(
      Array.from({ length: 12 }, (_, index) => [
        `a${index}/action.yml`,
        action(
          `run: step ${index}\n      shell: bash`,
          `uses: ./a${index + 1}`,
        ),
      ]),
    )
    const commands = await trace('      - uses: ./a0\n', files)
    expect(commands.map(({ text }) => text)).toHaveLength(10)
  })

  it('counts their run steps, nested ones too, as steps of the job', async () => {
    const commands = await trace('      - uses: ./.github/actions/check\n', {
      '.github/actions/check/action.yml': action(
        'run: pnpm check:ci\n      shell: bash',
        'uses: ./tools/audit',
      ),
      'tools/audit/action.yaml': action(
        'run: pnpm audit\n      shell: bash',
        'uses: ./.github/actions/check',
      ),
    })
    expect(commands).toEqual([
      { text: 'pnpm check:ci', line: 5, enforcing: true },
      { text: 'pnpm audit', line: 5, enforcing: true },
    ])
  })

  it('reads one under the checkout path, and keeps what cannot fail', async () => {
    const commands = await trace(
      '      - uses: actions/checkout@v4\n        with: { path: app }\n' +
        '      - uses: ./app/.github/actions/check\n        continue-on-error: true\n',
      {
        '.github/actions/check/action.yml': action(
          'run: pnpm lint\n      shell: bash',
        ),
      },
    )
    expect(commands).toEqual([{ text: 'pnpm lint', line: 7, enforcing: false }])
  })
})
