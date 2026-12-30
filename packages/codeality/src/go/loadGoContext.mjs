import { relative } from 'node:path'

import { workflowJobIdOf } from '../ci/workflowJobIdOf.mjs'
import { readWorkflows } from '../conformance/readWorkflows.mjs'
import { repositoryRoot } from '../python/repositoryRoot.mjs'
import { goJobId } from './goJobId.mjs'

/** Everything the Go conformance checks read, gathered once. */
export async function loadGoContext(root, versions) {
  const repository = await repositoryRoot(root)
  const workflows = await readWorkflows(repository)
  const projectPath = relative(repository, root).replaceAll('\\', '/') || '.'
  const codealityWorkflow =
    workflows.find((w) => w.name === 'codeality.yml')?.text ?? ''
  return {
    root,
    versions,
    workflows,
    jobId: workflowJobIdOf(codealityWorkflow, projectPath, goJobId),
    codealityWorkflow,
  }
}
