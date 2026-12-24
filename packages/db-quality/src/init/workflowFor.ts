import { readFileSync } from 'node:fs'

import { assetPath } from '@/assetPath.js'
import { WORKFLOW_STEPS } from '@/init/WORKFLOW_STEPS.js'
import type { WorkflowManager } from '@/init/WorkflowManager.js'

// The asset is the pnpm workflow byte for byte, so the hashes of earlier
// releases keep their meaning; the other managers replace its steps.
/** The workflow for a package manager. */
export const workflowFor = (manager: WorkflowManager): string => {
  const { pnpm, [manager]: steps } = WORKFLOW_STEPS
  const lineOf = (prefix: string, value: string | undefined): string =>
    value === undefined ? '' : `${prefix}${value}\n`
  return readFileSync(assetPath('db-quality.yml'), 'utf8')
    .replace(lineOf('      - ', pnpm.setup), lineOf('      - ', steps.setup))
    .replace(
      lineOf('          cache: ', pnpm.cache),
      lineOf('          cache: ', steps.cache),
    )
    .replace(pnpm.install, steps.install)
    .replace(pnpm.gate, steps.gate)
}
