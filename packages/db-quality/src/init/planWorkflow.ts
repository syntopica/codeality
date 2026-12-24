import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import type { ManagedFile } from '@/init/ManagedFile.js'
import { pathInRepository } from '@/init/pathInRepository.js'
import { shippedWorkflowOrigin } from '@/init/shippedWorkflowOrigin.js'
import { withoutYamlFormatting } from '@/init/withoutYamlFormatting.js'
import { workflowFor } from '@/init/workflowFor.js'
import { workflowManagerOf } from '@/init/workflowManagerOf.js'

export const planWorkflow = (root: string, force: boolean): ManagedFile => {
  const relative = '.github/workflows/db-quality.yml'
  const path = join(root, relative)
  const inRepository = pathInRepository(root)
  // GitHub never runs a workflow of a package's own .github folder, and init
  // writes nothing outside the project, so it says what is left to do.
  if (inRepository !== '') {
    const dead = existsSync(path) ? 'this file never runs, delete it' : 'none'
    return {
      path: relative,
      disposition: 'unchanged',
      detail: `${dead}: GitHub runs only the workflows at the repository root; add one there that runs codeality-db gate in ${inRepository}`,
    }
  }
  const content = workflowFor(workflowManagerOf(root))
  if (!existsSync(path)) {
    const detail = 'runs codeality-db gate on push and pull request'
    return { path: relative, disposition: 'create', detail, content }
  }
  const existing = readFileSync(path, 'utf8')
  if (existing === content) {
    return { path: relative, disposition: 'unchanged', detail: 'identical' }
  }
  if (withoutYamlFormatting(existing) === withoutYamlFormatting(content)) {
    const detail = 'identical but for its formatting'
    return { path: relative, disposition: 'unchanged', detail }
  }
  const origin = shippedWorkflowOrigin(existing)
  if (origin !== undefined) {
    return {
      path: relative,
      disposition: 'merge',
      detail: `upgraded from the ${origin} workflow`,
      content,
    }
  }
  return force
    ? {
        path: relative,
        disposition: 'merge',
        detail: 'replaced (--force)',
        content,
      }
    : {
        path: relative,
        disposition: 'conflict',
        detail: 'differs from the shipped workflow',
      }
}
