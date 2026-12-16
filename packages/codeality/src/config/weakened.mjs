/**
 * The finding for a setting weaker than the baseline's: `info` when the
 * project wrote down why, `error` when it did not. An unexplained weaker
 * setting is how a gate quietly stops gating.
 */
export function weakened({
  id,
  subject,
  path,
  line,
  actual,
  expected,
  reason,
}) {
  return {
    id,
    subject,
    level: reason ? 'info' : 'error',
    actual: reason ? `${actual}: ${reason}` : actual,
    expected,
    evidence: [{ path, line: line ?? null }],
    detail: reason
      ? null
      : `Restore the baseline value in ${path}, or write a comment beside it saying why it differs.`,
  }
}
