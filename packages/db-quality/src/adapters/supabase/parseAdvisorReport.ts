import type { AdvisorReport } from '@/adapters/supabase/AdvisorReport.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { Finding } from '@/model/Finding.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'

/**
 * The advisors as findings, except `unused_index`: the inspect report of the
 * same audit names those indexes as BDB601, which projects already disable by
 * that code.
 */
export const parseAdvisorReport = (
  stdout: string,
  disabled: DisableEntry[],
): Finding[] => {
  const { results } = JSON.parse(stdout) as AdvisorReport
  return results.flatMap((entry) => {
    if (entry.name === 'unused_index') return []
    const code = `BDB500/${entry.name}`
    if (isDisabled(code, disabled)) return []
    const subject =
      entry.metadata?.schema && entry.metadata.name
        ? `${entry.metadata.schema}.${entry.metadata.name}`
        : ''
    const partial = {
      code,
      severity: 'error' as const,
      path: 'supabase',
      line: 0,
      message: entry.detail.replaceAll('\\`', '`'),
      subject,
    }
    return [
      { ...partial, fingerprint: fingerprintFinding(partial, entry.detail) },
    ]
  })
}
