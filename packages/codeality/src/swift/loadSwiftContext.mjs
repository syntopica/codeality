import { relative } from 'node:path'

import { readWorkflows } from '../conformance/readWorkflows.mjs'
import { repositoryRoot } from '../python/repositoryRoot.mjs'
import { swiftWorkflowJobId } from './swiftWorkflowJobId.mjs'

/** Everything the Swift conformance checks read, gathered once. */
export async function loadSwiftContext(root, versions) {
  const repository = await repositoryRoot(root)
  const workflows = await readWorkflows(repository)
  const projectPath = relative(repository, root).replaceAll('\\', '/') || '.'
  const codealityWorkflow =
    workflows.find((w) => w.name === 'codeality.yml')?.text ?? ''
  return {
    root,
    versions,
    workflows,
    jobId: swiftWorkflowJobId(codealityWorkflow, projectPath),
    codealityWorkflow,
  }
}
