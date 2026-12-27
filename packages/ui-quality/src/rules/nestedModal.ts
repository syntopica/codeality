import type { Rule } from '@/rules/Rule.js'
import { stackedModalsOf } from '@/rules/stackedModalsOf.js'

// A dialog opened from a dialog hides the task it belongs to and leaves the
// reader to work out what each close button closes. A question that needs an
// answer (`role=alertdialog`) may sit on top. Only what the route's clicks
// leave open is seen.
export const nestedModal: Rule = (snapshot) => {
  const modals = stackedModalsOf(snapshot)
  const top = modals.at(-1)
  if (modals.length < 2 || !top) return []
  return [
    {
      rule: 'nested-modal',
      severity: 'error',
      message: `${String(modals.length)} modal dialogs are open one over another; do the inner step inside the first dialog, or on a page of its own`,
      subject: top.selector,
      identity: top.selector,
    },
  ]
}
