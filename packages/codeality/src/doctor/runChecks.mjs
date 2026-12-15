import { matchWaiver } from './matchWaiver.mjs'
import { toFinding } from './toFinding.mjs'

/**
 * Runs check descriptors in order against one context and returns uniform
 * findings. A check whose `requires` names a check that produced an open
 * error does not run: it yields one `blocked` finding instead, so a missing
 * package no longer hides every wiring check behind it (the old `--check`
 * stopped there). A check that throws yields one `unknown` finding with the
 * error, and the rest still run. `onOpen(check, ctx, finding)` is awaited for
 * each open finding; `install` collects its operations there.
 */
export async function runChecks(checks, ctx, { scope, waivers, onOpen }) {
  const findings = []
  const failed = new Set()
  for (const check of checks) {
    if (!check.applies(ctx)) continue
    const blocker = (check.requires ?? []).find((id) => failed.has(id))
    let legacy
    if (blocker) {
      legacy = [
        {
          id: check.id,
          level: 'error',
          status: 'blocked',
          message: `blocked by ${blocker}`,
        },
      ]
    } else {
      try {
        legacy = await check.inspect(ctx)
      } catch (error) {
        legacy = [
          {
            id: check.id,
            level: 'error',
            status: 'unknown',
            message: String(error?.message ?? error),
          },
        ]
      }
    }
    for (const item of legacy) {
      const finding = toFinding(item, scope)
      const waiver = matchWaiver(finding, waivers)
      if (waiver) {
        finding.status = 'waived'
        finding.waiver = {
          reason: waiver.reason,
          expires: waiver.expires ?? null,
        }
      }
      if (
        finding.severity === 'error' &&
        (finding.status === 'open' || finding.status === 'blocked')
      ) {
        failed.add(check.id)
      }
      if (finding.status === 'open') await onOpen?.(check, ctx, finding)
      findings.push(finding)
    }
  }
  return findings
}
