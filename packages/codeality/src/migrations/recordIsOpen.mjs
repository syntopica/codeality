import { evaluatePredicate } from './evaluatePredicate.mjs'

/** Whether a migration record applies to a project and is not done yet. */
export async function recordIsOpen(record, facts) {
  return (
    (await evaluatePredicate(record.applies, facts)) &&
    !(await evaluatePredicate(record.verify, facts))
  )
}
