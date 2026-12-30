import { describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'
import type { Report } from '@/model/Report.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

const HOOK =
  'pre-commit:\n  commands:\n    lint:\n      run: pnpm exec eslint .\n'

const RULE = 'uncached-hook-lint'

const check = async (files: Record<string, string>) => {
  const rooted = Object.fromEntries(
    Object.entries(files).map(([path, text]) => [`/repo/${path}`, text]),
  )
  const io = commandIoFor(rooted, [], [])
  const code = await runCli(['check', '--json'], io)
  const report = io.out.length
    ? (JSON.parse(io.out.join('')) as Report)
    : { findings: [], observations: [] }
  return {
    code,
    err: io.err.join(''),
    rules: report.findings.map((finding) => finding.rule),
    observed: report.observations.map(({ name }) => name),
    unread: report.observations
      .filter(({ name }) => name === 'lefthook-unread')
      .flatMap(({ evidence }) => evidence),
  }
}

describe('the lefthook config that check reads', () => {
  it('includes what it extends, at any depth, and survives a cycle', async () => {
    const result = await check({
      'lefthook.yml': 'extends: [cfg/a.yml]\n',
      'cfg/a.yml': 'extends: [cfg/b.yml, lefthook.yml]\n',
      'cfg/b.yml': `extends: [cfg/a.yml]\n${HOOK}`,
    })
    expect(result.rules).toEqual([RULE])
    expect(result.unread).toEqual([])
  })

  it('says which extended file and remote it did not read', async () => {
    const result = await check({
      'lefthook.yml':
        'extends: [cfg/gone.yml, ../up.yml]\nremotes:\n  - git_url: x\n',
    })
    expect(result.unread).toEqual([
      'a remote config',
      'extends cfg/gone.yml',
      'extends ../up.yml',
    ])
  })

  it.each(['lefthook-local.yml', '.lefthook-local.toml'])(
    'names %s, which only one developer has, as not read',
    async (name) => {
      const result = await check({ 'lefthook.yml': HOOK, [name]: '' })
      expect(result.rules).toEqual([RULE])
      expect(result.unread).toEqual([name])
    },
  )

  it.each([
    ['.lefthook.yml', HOOK],
    ['.config/lefthook.yaml', HOOK],
    [
      'lefthook.json',
      '{"pre-commit":{"commands":{"lint":{"run":"pnpm exec eslint ."}}}}',
    ],
    [
      '.lefthook.jsonc',
      '// hooks\n{"pre-commit":{"jobs":[{"run":"pnpm exec eslint ."}]}}',
    ],
    [
      'lefthook.toml',
      '[pre-commit.commands.lint]\nrun = "pnpm exec eslint ."\n',
    ],
  ])('is found as %s', async (name, text) => {
    expect((await check({ [name]: text })).rules).toEqual([
      'uncached-hook-lint',
    ])
  })

  it.each([
    ['lefthook.yml', 'pre-push: [\n', 'YAML'],
    ['lefthook.toml', 'pre-push = [\n', 'TOML'],
    ['lefthook.json', '{', 'JSON'],
  ])('exits 2 and names a broken %s', async (name, text, type) => {
    const result = await check({ [name]: text })
    expect(result.code).toBe(2)
    expect(result.err).toContain(`${name} is not valid ${type}`)
  })

  it('names a broken extended file', async () => {
    const result = await check({
      'lefthook.yml': 'extends: [cfg/a.yml]\n',
      'cfg/a.yml': 'pre-push: [\n',
    })
    expect(result.code).toBe(2)
    expect(result.err).toContain('cfg/a.yml is not valid YAML')
  })

  it.each([
    'pre-commit:\n  scripts:\n    lint.sh:\n      runner: bash\n',
    'pre-commit:\n  jobs:\n    - script: lint.sh\n      runner: sh\n',
    'source_dir: hooks\npre-commit:\n  scripts:\n    lint.sh: {}\n',
  ])('reads the script file a hook runs', async (config) => {
    const folder = config.startsWith('source_dir') ? 'hooks' : '.lefthook'
    const result = await check({
      'lefthook.yml': config,
      [`${folder}/pre-commit/lint.sh`]: '#!/bin/sh\npnpm exec eslint .\n',
    })
    expect(result.rules).toEqual([RULE])
  })

  it('sees the suite a script file runs', async () => {
    const result = await check({
      'lefthook.yml':
        'pre-push:\n  scripts:\n    gate.sh:\n      runner: bash\n',
      '.lefthook/pre-push/gate.sh': 'pnpm run lint\npnpm test\n',
      'package.json':
        '{"scripts":{"lint":"eslint . --cache","test":"vitest run"}}',
    })
    expect(result.observed).toContain('hook-runs-full-gate')
  })

  it('does not read a script another language runs as shell', async () => {
    const result = await check({
      'lefthook.yml':
        'pre-commit:\n  scripts:\n    lint.js:\n      runner: node\n',
      '.lefthook/pre-commit/lint.js': 'pnpm exec eslint .\n',
    })
    expect(result.rules).toEqual([])
  })
})
