import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { BASELINE_FILENAME } from '@/baseline/BASELINE_FILENAME.js'
import { unjudgedEntries } from '@/baseline/unjudgedEntries.js'
import type { CommandIo } from '@/commands/CommandIo.js'
import type { DbQualityConfig } from '@/config/DbQualityConfig.js'
import type { Finding } from '@/model/Finding.js'
import { PACKAGE_VERSION } from '@/packageVersion.js'
import { runProjectPrettier } from '@/tools/runProjectPrettier.js'
import { classifyFindings } from '@syntopica/gate-kit/classifyFindings'
import { readBaseline } from '@syntopica/gate-kit/readBaseline'
import { writeBaseline } from '@syntopica/gate-kit/writeBaseline'

/** Writes the findings as the baseline, keeping the recorded entries this run could not judge. */
export const recordBaseline = (
  io: CommandIo,
  config: DbQualityConfig,
  findings: Finding[],
  planCheckSkipped: boolean,
): void => {
  const kept = existsSync(join(io.root, BASELINE_FILENAME))
    ? unjudgedEntries(
        classifyFindings(
          findings,
          readBaseline(io.root, BASELINE_FILENAME, 'codeality-db'),
        ).resolved,
        io.root,
        config,
        planCheckSkipped,
      )
    : []
  writeBaseline(io.root, BASELINE_FILENAME, {
    schemaVersion: 1,
    toolVersion: PACKAGE_VERSION,
    entries: [...findings.map((finding) => finding.fingerprint), ...kept],
  })
  runProjectPrettier(io.runner, io.root, [BASELINE_FILENAME])
  const carried =
    kept.length > 0
      ? ` and kept ${String(kept.length)} that need the query database`
      : ''
  io.stdout(
    `recorded ${String(findings.length)} findings${carried} in ${BASELINE_FILENAME}\n`,
  )
}
