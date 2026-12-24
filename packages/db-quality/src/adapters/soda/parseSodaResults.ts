import { assertSodaEvaluated } from '@/adapters/soda/assertSodaEvaluated.js'
import type { SodaResultsDocument } from '@/adapters/soda/SodaResultsDocument.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { Finding } from '@/model/Finding.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'

/** The failed and warned checks of a scan as findings; `secrets` never reach the message of a scan that did not finish. */
export const parseSodaResults = (
  json: string,
  sodaDir: string,
  disabled: DisableEntry[],
  secrets: string[] = [],
): Finding[] => {
  const document = JSON.parse(json) as SodaResultsDocument
  assertSodaEvaluated(document, secrets)
  return document.checks.flatMap((check) => {
    if (check.outcome !== 'fail' && check.outcome !== 'warn') return []
    const code = `BDB700/${check.name}`
    if (isDisabled(code, disabled)) return []
    const partial = {
      code,
      severity: 'error' as const,
      path: `${sodaDir}/checks.yml`,
      line: 0,
      message: `check ${check.outcome === 'fail' ? 'failed' : 'warned'}: ${check.name}`,
      subject: [check.table, check.column].filter(Boolean).join('.'),
    }
    return [
      { ...partial, fingerprint: fingerprintFinding(partial, check.name) },
    ]
  })
}
