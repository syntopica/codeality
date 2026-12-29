import { taskCalls } from './taskCalls.mjs'

/**
 * The package scripts CI actually runs.
 *
 * Asserting that a workflow names `check:ci` would have been the wrong
 * question. consumer-g runs every gate in CI as its own step - `pnpm run
 * type-check`, `pnpm run lint`, `pnpm run dupes` - and never says `check:ci`
 * anywhere; it is the best-wired repository in the estate and a name-matching
 * check called it unwired. What matters is which gates the pipeline reaches,
 * so that is what gets measured.
 *
 * Only scripts the project defines are returned: `pnpm install` and
 * `pnpm audit` are not entrypoints, and a workflow is full of shell that is
 * not a package script.
 */
export function ciEntrypoints(workflows, scripts) {
  const entries = new Set()

  for (const workflow of workflows) {
    for (const { task, root, virtual } of taskCalls(
      workflow.text,
      Object.keys(scripts),
    )) {
      if (root && (virtual || Object.hasOwn(scripts, task))) entries.add(task)
    }
  }

  return [...entries]
}
