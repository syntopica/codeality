import { join } from 'node:path'

import { parse } from 'smol-toml'

import { hashCommentReason } from '../../config/hashCommentReason.mjs'
import { lineOfEntry } from '../../config/lineOfEntry.mjs'
import { readProjectFile } from '../../config/readProjectFile.mjs'
import { readReference } from '../../config/readReference.mjs'
import { weakened } from '../../config/weakened.mjs'
import { lintLevel } from '../../rust/lintLevel.mjs'
import { workspaceMembers } from '../../rust/workspaceMembers.mjs'

/**
 * The lints table of Cargo.toml against the shipped one: no baseline lint is
 * missing or at a lower level without a reason, and every workspace member
 * inherits the table.
 */
export async function lintsFindings(root) {
  const text = (await readProjectFile(root, 'Cargo.toml')) ?? ''
  const manifest = parse(text)
  const path = 'Cargo.toml'
  const table = manifest.workspace?.lints ?? manifest.lints ?? {}
  const reference = parse(await readReference('workspace-lints')).workspace
    .lints
  const findings = []
  for (const [group, lints] of Object.entries(reference)) {
    for (const [lint, entry] of Object.entries(lints)) {
      const expected = entry.level ?? entry
      const own = table[group]?.[lint]
      if (expected === 'allow' || lintLevel(own) >= lintLevel(expected)) {
        continue
      }
      const line = own === undefined ? null : lineOfEntry(text, lint)
      findings.push(
        weakened({
          id: 'rust:config',
          subject: `${group}::${lint}`,
          path,
          line,
          actual:
            own === undefined
              ? `${lint} is not in the lints table`
              : `${lint} is ${own.level ?? own}`,
          expected,
          reason: line && hashCommentReason(text, line),
        }),
      )
    }
  }
  if (!manifest.workspace?.lints) return findings

  const members = await workspaceMembers(root, manifest.workspace)
  for (const member of [...(manifest.package ? ['.'] : []), ...members]) {
    const own = await readProjectFile(root, join(member, 'Cargo.toml'))
    if (own === null || parse(own).lints?.workspace === true) continue
    findings.push({
      id: 'rust:config',
      subject: `member:${member}`,
      level: 'error',
      actual: `${join(member, 'Cargo.toml')} does not inherit the workspace lints`,
      expected: '[lints] workspace = true',
      evidence: [{ path: join(member, 'Cargo.toml'), line: null }],
      detail: 'Add `[lints]` with `workspace = true`.',
    })
  }
  return findings
}
