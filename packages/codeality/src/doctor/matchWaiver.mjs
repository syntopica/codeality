import { WAIVER_ALIASES } from './waiverAliases.mjs'

/**
 * The waiver that covers a finding, or null. A waiver matches on `id`, and on
 * `project` and `subject` when it names them. When several match, the one
 * naming more of them wins, so a narrow waiver is never shadowed by a broad
 * one declared earlier.
 */
export function matchWaiver(finding, waivers) {
  let best = null
  let bestScore = -1
  for (const waiver of waivers) {
    if (
      waiver.id !== finding.id &&
      !(WAIVER_ALIASES[finding.id] ?? []).includes(waiver.id)
    ) {
      continue
    }
    if (waiver.project != null && waiver.project !== finding.project) continue
    if (waiver.subject != null && waiver.subject !== finding.subject) continue
    const score = (waiver.project != null) + (waiver.subject != null)
    if (score > bestScore) {
      best = waiver
      bestScore = score
    }
  }
  return best
}
