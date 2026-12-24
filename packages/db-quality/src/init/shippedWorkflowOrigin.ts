import { sha256Of } from '@/init/sha256Of.js'
import { SHIPPED_WORKFLOW_HASHES } from '@/init/SHIPPED_WORKFLOW_HASHES.js'
import { withoutYamlFormatting } from '@/init/withoutYamlFormatting.js'
import { WORKFLOW_STEPS } from '@/init/WORKFLOW_STEPS.js'
import { workflowFor } from '@/init/workflowFor.js'
import type { WorkflowManager } from '@/init/WorkflowManager.js'

/** Which workflow of ours the text is, when nobody edited it: one of an earlier release, or the current one for another package manager. */
export const shippedWorkflowOrigin = (text: string): string | undefined => {
  const existing = withoutYamlFormatting(text)
  const version = SHIPPED_WORKFLOW_HASHES[sha256Of(existing)]
  if (version !== undefined) return version
  const managers = Object.keys(WORKFLOW_STEPS) as WorkflowManager[]
  return managers.find(
    (manager) => withoutYamlFormatting(workflowFor(manager)) === existing,
  )
}
