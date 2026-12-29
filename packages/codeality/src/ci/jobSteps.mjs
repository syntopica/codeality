import { posix } from 'node:path'

import { neverRuns } from './neverRuns.mjs'

// GitHub's own limit on composite actions inside one another.
const MAX_NESTING = 10

/**
 * The steps a job runs, those of the local actions it uses in their place.
 * Each comes as `{ step, index, continueOnError, composite }`, `index` being
 * the step of the job. `actions` are the parsed local `action.yml` files.
 */
export function jobSteps({ steps, actions, checkout, seen = new Set() }) {
  return (steps ?? []).flatMap((step, index) => {
    if (neverRuns(step)) return []
    const uses = String(step?.uses ?? '')
    if (!uses.startsWith('./')) {
      return [{ step, index, continueOnError: false, composite: false }]
    }
    const path = posix.join(uses, '.')
    const prefix = checkout ? `${posix.join(checkout, '.')}/` : null
    const dir =
      prefix && path.startsWith(prefix) ? path.slice(prefix.length) : path
    const action = actions.find(({ name }) => name === dir)
    if (!action || seen.has(dir) || seen.size >= MAX_NESTING) return []
    return jobSteps({
      steps: action.runs?.steps,
      actions,
      checkout,
      seen: new Set([...seen, dir]),
    }).map((inner) => ({
      step: inner.step,
      index,
      continueOnError:
        inner.continueOnError || step['continue-on-error'] === true,
      composite: true,
    }))
  })
}
