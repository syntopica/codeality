import { sortFindings } from './sortFindings.mjs'

/**
 * Findings as text, grouped by repository and then project. Within a project
 * the findings that count come first; waived ones follow with the reason
 * that waived them, so a waiver stays visible without reading as a failure.
 */
export function renderHuman(findings) {
  const marker = { error: 'FAIL', warn: 'WARN', info: 'note' }
  const lines = []
  let repo = null
  let project = null
  let ecosystem = null
  let waived = []
  const flushWaived = () => {
    if (!waived.length) return
    lines.push('    waived:')
    for (const finding of waived) {
      const subject = finding.subject ? ` ${finding.subject}` : ''
      lines.push(
        `      ${finding.id}${subject}  ${finding.waiver?.reason ?? ''}`,
      )
    }
    waived = []
  }
  for (const finding of sortFindings(findings)) {
    if (
      finding.repo !== repo ||
      finding.project !== project ||
      finding.ecosystem !== ecosystem
    ) {
      flushWaived()
      if (finding.repo !== repo) lines.push(finding.repo)
      lines.push(`  ${finding.project} (${finding.ecosystem})`)
      repo = finding.repo
      project = finding.project
      ecosystem = finding.ecosystem
    }
    if (finding.status === 'waived') {
      waived.push(finding)
      continue
    }
    const subject = finding.subject ? ` ${finding.subject}` : ''
    const status = finding.status === 'open' ? '' : ` (${finding.status})`
    lines.push(
      `    ${marker[finding.severity] ?? finding.severity}  ${finding.id}${subject}${status}  ${finding.actual ?? ''}`,
    )
    if (finding.expected) lines.push(`          expected: ${finding.expected}`)
    for (const { path, line } of finding.evidence) {
      lines.push(`          at ${line ? `${path}:${line}` : path}`)
    }
    if (finding.fix?.text) lines.push(`          fix: ${finding.fix.text}`)
  }
  flushWaived()
  return lines.length ? `${lines.join('\n')}\n` : ''
}
