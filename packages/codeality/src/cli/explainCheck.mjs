import { checksFor } from '../doctor/registry.mjs'
import { findingOwner } from './findingOwner.mjs'

/**
 * What a check verifies, for `codeality explain <id>`: its id, the
 * ecosystems and scope it runs in, its description, what it requires and
 * whether `codeality install` plans its fix.
 * Accepts every id `doctor` prints: a check id (`ci:gates`), a legacy finding
 * id that an npm check reports (`lint-flag` -> `npm:lint-flag`), a finding id
 * of another check (`findingOwner`) and `exceptions` and `projects:none`, which no check emits.
 * Null for an id nothing has.
 */
export function explainCheck(id) {
  if (id === 'projects:none') {
    return 'projects:none (repo, repository)\n  The run found no project of a supported ecosystem, so no project check ran.\n'
  }
  if (/^exceptions(?::|$)/.test(id)) {
    return 'exceptions (repo, repository)\n  Every waiver in baseline.exceptions.json is valid, has a reason, has not expired and still matches a finding.\n'
  }
  const all = ['npm', 'python', 'dart', 'go', 'swift', 'rust', 'repo'].flatMap(
    (ecosystem) => checksFor(ecosystem),
  )
  const target = [id, `npm:${id}`, findingOwner(id)].find((candidate) =>
    all.some((check) => check.id === candidate),
  )
  if (!target) return null
  const matches = all.filter((check) => check.id === target)
  const [first] = matches
  const ecosystems = [...new Set(matches.map((check) => check.ecosystem))]
  return [
    `${target} (${ecosystems.join(', ')}, ${first.scope})`,
    `  ${first.description}`,
    ...(first.requires?.length
      ? [`  requires: ${first.requires.join(', ')}`]
      : []),
    ...(matches.some((check) => check.plan)
      ? ['  install: `codeality install` plans the fix for this check']
      : []),
    '',
  ].join('\n')
}
