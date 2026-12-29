import type { Finding } from '@/model/Finding.js'

/** `detailOf` adds indented lines under a finding. */
export const renderFindings = (
  findings: Finding[],
  detailOf: (finding: Finding) => string[] = () => [],
): string =>
  [
    ...findings.map((f) =>
      [
        `${f.route} [${f.screens.join(', ')}] ${f.severity} ${f.rule}: ${f.message}${f.subject ? `\n    at ${f.subject}` : ''}`,
        ...detailOf(f),
      ].join('\n'),
    ),
    `${String(findings.length)} findings`,
  ].join('\n')
