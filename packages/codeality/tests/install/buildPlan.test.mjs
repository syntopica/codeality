import { describe, expect, it } from 'vitest'

import { buildPlan } from '../../src/install/buildPlan.mjs'
import { contentHash } from '../../src/install/contentHash.mjs'
import { finding } from '../doctor/finding.mjs'

const manifest =
  '{\n  "scripts": {\n    "lint": "eslint ."\n  },\n  "devDependencies": {\n    "@syntopica/eslint-config": "^0.5.0"\n  }\n}\n'
const read = (path) => (path === 'package.json' ? manifest : null)

const script = (name, value, subject = name) => ({
  kind: 'file',
  check: 'gate',
  subject,
  project: '.',
  path: 'package.json',
  edit: { type: 'json-set', pointer: ['scripts', name], value, owned: false },
})
const add = (spec, project = '.') => ({
  kind: 'command',
  check: 'npm:packages',
  subject: spec,
  project,
  action: 'add',
  packages: [spec],
})
const entry = (operations, overrides) => ({
  finding: finding(overrides),
  operations,
})

describe('buildPlan', () => {
  it('merges the edits of one file and records both hashes', async () => {
    const plan = await buildPlan({
      collected: [
        entry([script('knip', 'knip')]),
        entry([script('dupes', 'baseline-dupes')]),
      ],
      read,
    })
    expect(plan.files).toHaveLength(1)
    const [file] = plan.files
    expect(file.path).toBe('package.json')
    expect(file.expect).toBe(contentHash(manifest))
    expect(file.post).toBe(contentHash(file.text))
    expect(JSON.parse(file.text).scripts).toEqual({
      lint: 'eslint .',
      dupes: 'baseline-dupes',
      knip: 'knip',
    })
    expect(plan.commands).toEqual([])
  })

  it('lists a conflict and still applies the other edits of the file', async () => {
    const plan = await buildPlan({
      collected: [
        entry([script('lint', 'eslint . --max-warnings 0')]),
        entry([script('knip', 'knip')]),
      ],
      read,
    })
    expect(plan.conflicts).toEqual([
      {
        check: 'gate',
        subject: 'lint',
        project: '.',
        path: 'package.json',
        reason: 'scripts.lint is "eslint ."',
        proposed: '"eslint . --max-warnings 0"',
      },
    ])
    expect(JSON.parse(plan.files[0].text).scripts.knip).toBe('knip')
  })

  it('reinstalls after a dependency range changes', async () => {
    const plan = await buildPlan({
      collected: [
        entry([
          {
            kind: 'file',
            check: 'version-ranges',
            subject: '@syntopica/eslint-config',
            project: '.',
            path: 'package.json',
            edit: {
              type: 'json-set',
              pointer: ['devDependencies', '@syntopica/eslint-config'],
              value: '^0.6.0',
              owned: true,
            },
          },
        ]),
      ],
      read,
    })
    expect(
      plan.commands.map(({ project, action }) => [project, action]),
    ).toEqual([['.', 'install']])
  })

  it('merges the packages of one project into one command, and drops the install it implies', async () => {
    const plan = await buildPlan({
      collected: [
        entry([add('b@^1.0.0')]),
        entry([add('a@^2.0.0')]),
        entry([add('a@^2.0.0')]),
        entry([
          {
            kind: 'command',
            check: 'npm:lockfile',
            subject: 'missing',
            project: '.',
            action: 'install',
          },
        ]),
        entry([add('c@^3.0.0', 'apps/web')]),
      ],
      read,
    })
    expect(
      plan.commands.map(({ project, action, packages }) => [
        project,
        action,
        packages,
      ]),
    ).toEqual([
      ['.', 'add', ['a@^2.0.0', 'b@^1.0.0']],
      ['apps/web', 'add', ['c@^3.0.0']],
    ])
  })

  it('lists findings without operations as manual, but not info', async () => {
    const plan = await buildPlan({
      collected: [
        entry(null, {
          id: 'eslint:presets',
          subject: 'code-quality',
          fix: { kind: 'manual', text: 'Compose the preset.' },
        }),
        entry(null, { severity: 'info' }),
        entry([]),
      ],
      read,
    })
    expect(plan.manual).toEqual([
      {
        check: 'eslint:presets',
        subject: 'code-quality',
        project: '.',
        text: 'Compose the preset.',
      },
    ])
  })

  it('is the same plan whatever order the findings come in', async () => {
    const collected = [
      entry([script('knip', 'knip')]),
      entry([add('b@^1.0.0')]),
      entry([script('dupes', 'baseline-dupes')]),
      entry([add('a@^2.0.0')]),
    ]
    const forward = await buildPlan({ collected, read })
    const backward = await buildPlan({
      collected: collected.toReversed(),
      read,
    })
    expect(JSON.stringify(backward)).toBe(JSON.stringify(forward))
  })
})
