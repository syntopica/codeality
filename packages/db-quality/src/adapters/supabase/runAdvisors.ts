import { parseAdvisorReport } from '@/adapters/supabase/parseAdvisorReport.js'
import { supabaseJson } from '@/adapters/supabase/supabaseJson.js'
import type { AuditTarget } from '@/audit/AuditTarget.js'
import { targetArgs } from '@/audit/targetArgs.js'
import type { DisableEntry } from '@/config/DisableEntry.js'
import type { Finding } from '@/model/Finding.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/** Runs the project's advisors. `--level info` because the CLI hides INFO lints by default, and here every lint is a finding. */
export const runAdvisors = (
  runner: CommandRunner,
  root: string,
  target: AuditTarget,
  disabled: DisableEntry[],
): Finding[] =>
  parseAdvisorReport(
    supabaseJson(
      runner,
      root,
      [
        'db',
        'advisors',
        '--type',
        'all',
        '--level',
        'info',
        '--output-format',
        'json',
        ...targetArgs(target),
      ],
      'supabase advisors',
    ),
    disabled,
  )
