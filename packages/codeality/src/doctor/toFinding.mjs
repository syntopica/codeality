/**
 * Lifts a legacy finding `{ id, level, message, detail?, fix? }` into the
 * uniform shape every `doctor` output uses. The keys are built in one fixed
 * order so `--json` output is byte-stable. A legacy finding that already went
 * through `runConformance`'s waiver pass carries `waiver` and becomes
 * `waived`, keeping its reason for the renderers.
 */
export function toFinding(legacy, scope) {
  const result = {
    schemaVersion: 1,
    repo: scope.repo,
    project: scope.project,
    ecosystem: scope.ecosystem,
    id: legacy.id,
    subject: legacy.subject ?? null,
    severity: legacy.level,
    status: legacy.status ?? (legacy.waiver ? 'waived' : 'open'),
    expected: legacy.expected ?? null,
    actual: legacy.actual ?? legacy.message ?? null,
    evidence: legacy.evidence ?? [],
    fix: legacy.fix
      ? { kind: 'auto', operation: legacy.fix, text: legacy.detail ?? null }
      : { kind: 'manual', text: legacy.detail ?? null },
  }
  // What a check's `plan` reads instead of parsing `actual`; not enumerable,
  // so no renderer prints it.
  if (legacy.data) {
    Object.defineProperty(result, 'data', { value: legacy.data })
  }
  if (legacy.waiver) {
    result.waiver = {
      reason: legacy.waiver.reason,
      expires: legacy.waiver.expires ?? null,
    }
  }
  return result
}
