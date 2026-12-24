import { BASELINE_FILENAME } from '@/baseline/BASELINE_FILENAME.js'
import { renderClassified } from '@/baseline/renderClassified.js'
import { unjudgedEntries } from '@/baseline/unjudgedEntries.js'
import type { CommandIo } from '@/commands/CommandIo.js'
import type { DbQualityConfig } from '@/config/DbQualityConfig.js'
import type { Finding } from '@/model/Finding.js'
import type { ClassifiedFindings } from '@syntopica/gate-kit/ClassifiedFindings'
import { classifyFindings } from '@syntopica/gate-kit/classifyFindings'
import { readBaseline } from '@syntopica/gate-kit/readBaseline'

/** Compares the findings with the baseline and prints the counts; an entry this run could not judge is not resolved. */
export const checkBaseline = (
  io: CommandIo,
  config: DbQualityConfig,
  findings: Finding[],
  planCheckSkipped: boolean,
): ClassifiedFindings<Finding> => {
  const classified = classifyFindings(
    findings,
    readBaseline(io.root, BASELINE_FILENAME, 'codeality-db'),
  )
  const unjudged = new Set(
    unjudgedEntries(classified.resolved, io.root, config, planCheckSkipped),
  )
  const judged = {
    ...classified,
    resolved: classified.resolved.filter((entry) => !unjudged.has(entry)),
  }
  io.stdout(`${renderClassified(judged)}\n`)
  return judged
}
