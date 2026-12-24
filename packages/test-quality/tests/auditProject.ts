import { spawnSync } from 'node:child_process'

import type { Finding } from '@/model/Finding.js'
import type { Observation } from '@/model/Observation.js'
import { CLI_BIN } from '@tests/CLI_BIN.js'
import { fixturePath } from '@tests/fixturePath.js'

/** Runs the built CLI on a project and reads its JSON report. */
export const auditProject = (
  command: string,
  args: string[] = [],
  project = fixturePath('suite'),
  env: NodeJS.ProcessEnv = process.env,
): {
  status: number | null
  rules: Finding[]
  observations: Observation[]
} => {
  const run = spawnSync(
    'node',
    [CLI_BIN, '--project', project, command, '--json', ...args],
    {
      encoding: 'utf8',
      env,
    },
  )
  const report = JSON.parse(run.stdout) as {
    findings: Finding[]
    observations: Observation[]
  }
  return {
    status: run.status,
    rules: report.findings,
    observations: report.observations,
  }
}
