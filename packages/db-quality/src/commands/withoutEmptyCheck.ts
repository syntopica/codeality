import { noStackNotice } from '@/check/noStackNotice.js'
import type { StackSections } from '@/config/StackSections.js'
import type { Stage } from '@/gate/Stage.js'

// A project may adopt only the audit or the performance stage, so an empty
// check is no error; it must not print "passed" either. A recorded baseline
// runs under its own stage name and is still honoured.
/** The gate stages, with `check` marked skipped when no stack is configured. */
export const withoutEmptyCheck = (
  stages: Stage[],
  stacks: StackSections,
): Stage[] => {
  const skipped = noStackNotice(stacks)
  return skipped === undefined
    ? stages
    : stages.map((stage) =>
        stage.name === 'check' ? { ...stage, run: () => ({ skipped }) } : stage,
      )
}
