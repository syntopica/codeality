import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { env } from 'node:process'

import { auditPlan } from '@/audit/auditPlan.js'
import { runAudit } from '@/audit/runAudit.js'
import type { CheckContext } from '@/check/CheckContext.js'
import { isSupabaseProject } from '@/config/isSupabaseProject.js'
import type { Stage } from '@/gate/Stage.js'
import type { StageOutcome } from '@/gate/StageOutcome.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

// The link lives in a folder git ignores, so a CI checkout never has it. A
// token says the audit was meant to run there: without the link that is a
// failure. Without either (a pull request from a fork) the stage names why it
// measured nothing. A linked target cannot run every configured check; the
// notices say which ones were left out.
export const auditStage = (context: CheckContext): Stage => ({
  name: 'audit',
  rerun: () => 'codeality-db audit --linked --json',
  run: (): StageOutcome => {
    const { root, config } = context
    if (!config.audit.inGate || !isSupabaseProject(root))
      return 'not-applicable'
    if (existsSync(join(root, 'supabase/.temp/project-ref'))) {
      const target = { linked: true } as const
      const findings = runAudit({ ...context, target })
      const notices = auditPlan(config, target).skipped
      return notices.length === 0 ? findings : { findings, notices }
    }
    if (env['SUPABASE_ACCESS_TOKEN'])
      throw new ConfigError(
        'SUPABASE_ACCESS_TOKEN is set but the project is not linked, so nothing was audited; run "supabase link --project-ref <ref>" before the gate, or set audit.inGate to false',
      )
    return {
      skipped:
        'the project is not linked; run "supabase link", or set audit.inGate to false',
    }
  },
})
