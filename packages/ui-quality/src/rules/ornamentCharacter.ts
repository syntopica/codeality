import { captionsOf } from '@/rules/captionsOf.js'
import { ORNAMENT_LEAD } from '@/rules/ORNAMENT_LEAD.js'
import type { Rule } from '@/rules/Rule.js'

// A pilcrow or a star before a heading or a button caption says nothing, and
// a screen reader may read its name aloud.
export const ornamentCharacter: Rule = ({ elements }) =>
  captionsOf(elements)
    .filter(({ text }) => ORNAMENT_LEAD.test(text))
    .map(({ box, text }) => ({
      rule: 'ornament-character',
      severity: 'error',
      message: `"${text}" starts with an ornament that carries no meaning; remove it`,
      subject: box.selector,
      identity: box.signature,
    }))
