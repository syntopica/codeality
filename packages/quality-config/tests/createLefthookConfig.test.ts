import { describe, expect, it } from 'vitest'

import { createLefthookConfig } from '../src/lefthook'

type Commands = Record<string, Record<string, unknown>>
const commands = (config: Record<string, unknown>) =>
  (config['pre-commit'] as { commands: Commands }).commands

describe('createLefthookConfig', () => {
  it('has no backlog handling by default', () => {
    expect(JSON.stringify(createLefthookConfig())).not.toContain('tadu')
    expect(createLefthookConfig({ tadu: false })).toEqual(
      createLefthookConfig(),
    )
  })

  it('excludes the backlog from file checks and validates it with tadu', () => {
    const preCommit = commands(createLefthookConfig({ tadu: true }))
    for (const name of ['lint:fast', 'lint', 'format']) {
      expect(preCommit[name].exclude).toContain('.tadu/**')
    }
    expect(preCommit.backlog).toEqual({
      glob: [
        '.tadu/**',
        'todo/**',
        'TODO.md',
        'TODO_LOG.md',
        'TODO_HISTORY_INDEX.jsonl',
      ],
      skip: [{ run: '! command -v tadu' }],
      run: 'tadu doctor .',
    })
  })
  it('scans for secrets from a script, which lefthook does not skip', () => {
    expect(createLefthookConfig()['pre-push']).toEqual({
      scripts: { 'secrets.sh': { runner: 'sh' } },
    })
  })
  it('lets no pnpm command install dependencies from a hook', () => {
    const config = createLefthookConfig() as Record<
      string,
      { commands?: Commands }
    >
    const pnpm = Object.values(config)
      .flatMap((hook) => Object.values(hook.commands ?? {}))
      .filter((command) => String(command.run).startsWith('pnpm '))
    expect(pnpm).toHaveLength(4)
    for (const command of pnpm)
      expect(command.env).toEqual({
        pnpm_config_verify_deps_before_run: 'false',
      })
  })
})
