import { parseWorkflow } from '../ci/parseWorkflow.mjs'
import { matchActionRefs } from './matchActionRefs.mjs'

/**
 * Every remote action a workflow or a composite action uses, as `{ ref, line, pinned }`, `pinned`
 * when the reference is a full commit. Read from the parsed YAML, so a flow
 * mapping or a quoted key counts too; a workflow that does not parse is read
 * as text. Local (`./.github/actions/x`) and container (`docker://`)
 * references have no tag to move and are skipped.
 */
export function listActionRefs(text) {
  let refs
  try {
    const { jobs, runs, lineOf } = parseWorkflow({ name: 'workflow', text })
    refs = Object.entries(jobs).flatMap(([id, job]) => [
      { ref: job?.uses, line: lineOf(['jobs', id, 'uses']) },
      ...(Array.isArray(job?.steps) ? job.steps : []).map((step, index) => ({
        ref: step?.uses,
        line: lineOf(['jobs', id, 'steps', index, 'uses']),
      })),
    ])
    // A composite `action.yml` keeps its steps under `runs`.
    for (const [index, step] of (runs?.steps ?? []).entries()) {
      refs.push({
        ref: step?.uses,
        line: lineOf(['runs', 'steps', index, 'uses']),
      })
    }
  } catch {
    refs = matchActionRefs(text)
  }
  return refs
    .filter(
      ({ ref }) => typeof ref === 'string' && !/^(?:\.\/|docker:)/.test(ref),
    )
    .map(({ ref, line }) => ({
      ref,
      line,
      pinned: /@[0-9a-f]{40}$/.test(ref),
    }))
}
