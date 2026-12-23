import { checksFor } from '../doctor/registry.mjs'

/**
 * What a check verifies, for `codeality explain <id>`: its id, the
 * ecosystems and scope it runs in, its description, what it requires and
 * whether `codeality install` plans its fix.
 * Accepts a check id (`ci:gates`), a legacy finding id that an npm check
 * reports (`lint-flag` -> `npm:lint-flag`), a gate id (`gate:knip` ->
 * `ci:gates`) or an action pin (`action-pin:<ref>` -> `workflow:pins`). Null for an id no check has.
 */
export function explainCheck(id) {
  const all = ['npm', 'python', 'dart', 'go', 'swift', 'rust', 'repo'].flatMap(
    (ecosystem) => checksFor(ecosystem),
  )
  const wanted = [
    id,
    `npm:${id}`,
    id.startsWith('gate:') ? 'ci:gates' : null,
    id.startsWith('action-pin:') ? 'workflow:pins' : null,
  ]
  const target = wanted.find((candidate) =>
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
