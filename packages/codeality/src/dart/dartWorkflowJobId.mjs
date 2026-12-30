import { parseWorkflow } from '../ci/parseWorkflow.mjs'
import { dartJobId } from './dartJobId.mjs'
import { isNumberedJobId } from './isNumberedJobId.mjs'

/**
 * The job id codeality-dart init gives the project at `projectPath` in
 * `workflow`, as `workflow_job_id.dart` computes it: paths that ask for one id
 * (`apps/a-b` and `apps/a/b`) get `-2` for the project that comes second.
 */
export function dartWorkflowJobId(workflow, projectPath) {
  const base = dartJobId(projectPath)
  let jobs
  try {
    jobs = parseWorkflow({ name: 'codeality.yml', text: workflow }).jobs
  } catch {
    return base
  }
  const owner = (id) => jobs[id]?.defaults?.run?.['working-directory']
  const own = Object.keys(jobs).find(
    (id) => isNumberedJobId(id, base) && owner(id) === projectPath,
  )
  if (own) return own
  let id = base
  let number = 1
  // Taken only by a job whose own path asks for this id.
  while (
    typeof owner(id) === 'string' &&
    isNumberedJobId(id, dartJobId(owner(id)))
  ) {
    number += 1
    id = `${base}-${number}`
  }
  return id
}
