import { isNumberedJobId } from './isNumberedJobId.mjs'
import { parseWorkflow } from './parseWorkflow.mjs'

/**
 * The job id an `init --ci` gives the project at `projectPath` in the text of
 * codeality.yml, where `idOf` is the id a path asks for. Paths that ask for one
 * id (`apps/a-b` and `apps/a/b`) get `-2` for the project that comes second.
 */
export function workflowJobIdOf(workflow, projectPath, idOf) {
  const base = idOf(projectPath)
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
    isNumberedJobId(id, idOf(owner(id)))
  ) {
    number += 1
    id = `${base}-${number}`
  }
  return id
}
