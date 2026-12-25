import { describe, expect, it } from 'vitest'

import { operationsFromLegacyFix } from '../../src/install/operationsFromLegacyFix.mjs'
import { finding } from '../doctor/finding.mjs'

const ctxFor = (project, manifest = {}) => ({
  repo: { root: '/repo' },
  project: { path: project },
  npm: { manifest },
})
const withFix = (operation) =>
  finding({ id: 'lint-flag', fix: { kind: 'auto', operation, text: null } })
const edits = async (operation, ctx) =>
  (await operationsFromLegacyFix(withFix(operation), ctx))?.map(
    ({ path, edit }) => [path, edit],
  )

describe('operationsFromLegacyFix', () => {
  it('sets a script without owning it', async () => {
    expect(
      await edits(
        {
          kind: 'set-script',
          name: 'lint',
          value: 'eslint . --max-warnings 0',
        },
        ctxFor('apps/web'),
      ),
    ).toEqual([
      [
        'apps/web/package.json',
        {
          type: 'json-set',
          pointer: ['scripts', 'lint'],
          value: 'eslint . --max-warnings 0',
          owned: false,
        },
      ],
    ])
  })

  it('appends to a script as a proposed whole value, once', async () => {
    const fix = {
      kind: 'append-to-script',
      name: 'check:ci',
      value: 'pnpm knip',
    }
    expect(await edits(fix, ctxFor('.'))).toEqual([
      [
        'package.json',
        {
          type: 'json-set',
          pointer: ['scripts', 'check:ci'],
          value: 'pnpm knip',
          owned: false,
        },
      ],
    ])
    const [[, appended]] = await edits(
      fix,
      ctxFor('.', { scripts: { 'check:ci': 'pnpm lint' } }),
    )
    expect(appended.value).toBe('pnpm lint && pnpm knip')
    expect(
      await edits(
        fix,
        ctxFor('.', { scripts: { 'check:ci': 'pnpm lint && pnpm knip' } }),
      ),
    ).toEqual([])
  })

  it('raises a baseline dependency in the field that holds it', async () => {
    const fix = { kind: 'set-dependency', name: 'x', value: '^2.0.0' }
    const [[, dev]] = await edits(fix, ctxFor('.'))
    expect(dev).toEqual({
      type: 'json-set',
      pointer: ['devDependencies', 'x'],
      value: '^2.0.0',
      owned: true,
    })
    const [[, prod]] = await edits(
      fix,
      ctxFor('.', { dependencies: { x: '^1.0.0' } }),
    )
    expect(prod.pointer).toEqual(['dependencies', 'x'])
  })

  it('creates the workflow at the repository root only', async () => {
    const fix = { kind: 'write-workflow' }
    const [[path, edit]] = await edits(fix, ctxFor('.'))
    expect(path).toBe('.github/workflows/ci.yml')
    expect(edit.type).toBe('create')
    expect(edit.content).toContain('check:ci')
    expect(await edits(fix, ctxFor('apps/web'))).toBeUndefined()
  })

  it('inserts the coverage thresholds after the coverage block opens', async () => {
    const [[path, edit]] = await edits(
      {
        kind: 'insert-coverage-thresholds',
        path: '/repo/apps/web/vitest.config.ts',
      },
      ctxFor('apps/web'),
    )
    expect(path).toBe('apps/web/vitest.config.ts')
    expect(edit.type).toBe('insert-after')
    expect(edit.content).toContain('autoUpdate: true')
  })

  it('turns each insertion of a fix into an edit of the same file', async () => {
    const insertions = [
      { pattern: 'a', content: '1' },
      { pattern: 'b', content: '2' },
    ]
    expect(
      await edits(
        {
          kind: 'insert-after',
          path: '/repo/apps/web/vitest.config.ts',
          edits: insertions,
        },
        ctxFor('apps/web'),
      ),
    ).toEqual(
      insertions.map((edit) => [
        'apps/web/vitest.config.ts',
        { type: 'insert-after', ...edit },
      ]),
    )
  })

  it('has no operation for a fix it does not know', async () => {
    expect(await edits({ kind: 'future' }, ctxFor('.'))).toBeUndefined()
  })
})
