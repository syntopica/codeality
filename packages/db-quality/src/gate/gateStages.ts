import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { BASELINE_FILENAME } from '@/baseline/BASELINE_FILENAME.js'
import type { CheckContext } from '@/check/CheckContext.js'
import { runCheck } from '@/check/runCheck.js'
import { auditStage } from '@/gate/auditStage.js'
import { perfStage } from '@/gate/perfStage.js'
import type { Stage } from '@/gate/Stage.js'
import { perfRerun } from '@/report/perfRerun.js'
import { classifyFindings } from '@syntopica/gate-kit/classifyFindings'
import { readBaseline } from '@syntopica/gate-kit/readBaseline'

// A recorded baseline is the migration plan; the gate must honour it, or
// recording debt could never turn the gate green.
export const gateStages = (context: CheckContext): Stage[] => {
  const hasBaseline = existsSync(join(context.root, BASELINE_FILENAME))
  return [
    hasBaseline
      ? {
          name: 'baseline-check',
          run: () =>
            classifyFindings(
              runCheck(context),
              readBaseline(context.root, BASELINE_FILENAME, 'codeality-db'),
            ).new,
        }
      : { name: 'check', run: () => runCheck(context) },
    auditStage(context),
    { ...perfStage(context), rerun: (finding) => perfRerun(finding, '') },
  ]
}
