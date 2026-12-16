import { readProjectFile } from '../../config/readProjectFile.mjs'
import { planNativeFinding } from '../../native/planNativeFinding.mjs'
import { clippyFindings } from './clippyFindings.mjs'
import { lintsFindings } from './lintsFindings.mjs'

const FILES = [
  ['clippy.toml', ['.clippy.toml']],
  ['rustfmt.toml', ['.rustfmt.toml']],
  ['deny.toml', ['.deny.toml', '.cargo/deny.toml']],
  ['rust-toolchain.toml', ['rust-toolchain']],
]

/** The configuration behind clippy, rustfmt and cargo-deny. */
export const rustConfigCheck = {
  id: 'rust:config',
  ecosystem: 'rust',
  scope: 'project',
  description:
    'clippy.toml, rustfmt.toml, deny.toml and rust-toolchain.toml exist, clippy thresholds are not raised, and the Cargo lints table holds every baseline level and is inherited by each member.',
  plan: planNativeFinding,
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    const root = ctx.project.abs
    const findings = []
    for (const [name, alternatives] of FILES) {
      let present = false
      for (const candidate of [name, ...alternatives]) {
        present ||= (await readProjectFile(root, candidate)) !== null
      }
      if (present) continue
      findings.push({
        id: 'rust:config',
        subject: name,
        level: 'error',
        actual: `no ${name}`,
        expected: 'the file cargo-baseline ships',
        evidence: [],
        detail: '`cargo baseline init` creates the files that are missing.',
      })
    }
    return [
      ...findings,
      ...(await clippyFindings(root)),
      ...(await lintsFindings(root)),
    ]
  },
}
