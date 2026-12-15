/**
 * The process exit code for a set of findings: 3 when the run could not
 * complete, 1 when anything at error severity is open or blocked (and, under
 * `--strict`, any open or blocked warning and any unknown finding), else 0.
 * Waived findings and info never fail a run.
 */
export function exitCodeFor(findings, { strict, incomplete = false }) {
  if (incomplete) return 3
  const fails = (finding) => {
    if (finding.status === 'waived' || finding.severity === 'info') return false
    if (finding.status === 'unknown') return strict
    return finding.severity === 'error' || strict
  }
  return findings.some(fails) ? 1 : 0
}
