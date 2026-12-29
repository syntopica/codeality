import { describe, expect, it } from 'vitest'

import { rustConfigCheck } from '../../../src/checks/rust/rustConfigCheck.mjs'
import { readReference } from '../../../src/config/readReference.mjs'
import { briefFindings } from '../briefFindings.mjs'
import { projectCtx } from '../projectCtx.mjs'

const lints = await readReference('workspace-lints')
const wired = {
  'clippy.toml': await readReference('clippy'),
  'rustfmt.toml': '',
  'deny.toml': '',
  'rust-toolchain.toml': '',
  'Cargo.toml': `[workspace]\nmembers = ["crates/*"]\n${lints}`,
  'crates/a/Cargo.toml': '[package]\nname = "a"\n[lints]\nworkspace = true\n',
}
const run = async (files) =>
  rustConfigCheck.inspect(await projectCtx({ ...wired, ...files }))

describe('rust:config', () => {
  it('passes the files cargo-baseline ships', async () => {
    expect(await run({})).toEqual([])
  })

  it('accepts the table of a single crate', async () => {
    expect(
      await run({
        'Cargo.toml': `[package]\nname = "a"\n${lints.replaceAll('[workspace.lints', '[lints')}`,
      }),
    ).toEqual([])
  })

  it('reports weaker levels, raised thresholds and members left out', async () => {
    const findings = await run({
      'clippy.toml':
        'too-many-lines-threshold = 80\n\n# IPC signatures.\ntoo-many-arguments-threshold = 7\n\ncognitive-complexity-threshold = 8\n',
      'Cargo.toml': wired['Cargo.toml']
        .replace('unwrap_used = "deny"\n', '')
        .replace('todo = "deny"', '\ntodo = "warn"')
        .replace(
          'unsafe_code = "deny"',
          'unsafe_code = "warn" # JNI entry point',
        ),
      'crates/b/Cargo.toml': '[package]\nname = "b"\n',
    })
    expect(briefFindings(findings)).toEqual([
      'clippy::todo error',
      'clippy::unwrap_used error',
      'member:crates/b error',
      'rust::unsafe_code info',
      'too-many-arguments-threshold info',
      'too-many-lines-threshold error',
    ])
  })

  it('names a missing file', async () => {
    const files = { ...wired }
    delete files['deny.toml']
    expect(
      briefFindings(await rustConfigCheck.inspect(await projectCtx(files))),
    ).toEqual(['deny.toml error'])
  })

  it('accepts the files cargo reads from a parent folder or another name', async () => {
    const files = {
      'clippy.toml': wired['clippy.toml'],
      'rustfmt.toml': '',
      'rust-toolchain': 'stable',
      'apps/one/.config/deny.toml': '',
      'apps/one/Cargo.toml': `[package]\nname = "one"\n${lints.replaceAll('[workspace.lints', '[lints')}`,
    }
    const ctx = await projectCtx(files, { project: 'apps/one' })
    expect(await rustConfigCheck.inspect(ctx)).toEqual([])
  })

  it.each(['crates/*', 'crates/foo-*', 'crates/**', 'crates/foo-[ab]'])(
    'finds the members of %s',
    async (glob) => {
      const bare = '[package]\nname = "m"\n'
      const findings = await run({
        'Cargo.toml': wired['Cargo.toml'].replace(
          '["crates/*"]',
          `["${glob}"]\nexclude = ["crates/foo-x"]`,
        ),
        'crates/foo-a/Cargo.toml': bare,
        'crates/foo-b/Cargo.toml': bare,
        'crates/foo-x/Cargo.toml': bare,
      })
      expect(
        briefFindings(findings).filter((line) => line.startsWith('member:')),
      ).toEqual(['member:crates/foo-a error', 'member:crates/foo-b error'])
    },
  )

  it('does not walk around the repository for a member glob', async () => {
    const files = {
      'apps/one/Cargo.toml': wired['Cargo.toml'].replace(
        '["crates/*"]',
        '["../**", "crates/**/**/**", "crates/********z"]',
      ),
      'apps/one/crates/a/Cargo.toml': '[package]\nname = "a"\n',
      [`apps/one/crates/${'a'.repeat(40)}/README.md`]: '',
      'apps/two/Cargo.toml': '[package]\nname = "two"\n',
    }
    const ctx = await projectCtx(files, { project: 'apps/one' })
    const findings = briefFindings(await rustConfigCheck.inspect(ctx))
    expect(findings.filter((line) => line.startsWith('member:'))).toEqual([
      'member:crates/a error',
    ])
  })

  it('compares the thresholds of whichever clippy config is in use', async () => {
    const weak = 'cognitive-complexity-threshold = 999\n'
    const own = await run({ '.clippy.toml': weak })
    const threshold = own.find(
      (f) => f.subject === 'cognitive-complexity-threshold',
    )
    expect(threshold.level).toBe('error')
    expect(threshold.evidence).toEqual([{ path: '.clippy.toml', line: 1 }])

    const files = { 'clippy.toml': weak, 'apps/one/Cargo.toml': '' }
    const ctx = await projectCtx(files, { project: 'apps/one' })
    const inherited = await rustConfigCheck.inspect(ctx)
    expect(inherited.map((f) => f.evidence[0]?.path)).toContain(
      '../../clippy.toml',
    )
  })
})
