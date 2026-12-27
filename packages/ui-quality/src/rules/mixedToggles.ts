import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { MIN_FORMAT_ROWS } from '@/rules/MIN_FORMAT_ROWS.js'
import { rowGroups } from '@/rules/rowGroups.js'
import type { Rule } from '@/rules/Rule.js'
import { toggleKindOf } from '@/rules/toggleKindOf.js'

// A switch on one row, a checkbox on the next and On and Off buttons on the
// third ask for the same thing three ways. A row that holds two kinds (a
// selection checkbox beside a switch) uses each for its own purpose.
export const mixedToggles: Rule = ({ elements }) =>
  [...childrenIndexOf(elements).values()]
    .flatMap((siblings) => rowGroups(siblings, MIN_FORMAT_ROWS))
    .flatMap((rows) => {
      const byRow = rows.map(
        (row) =>
          new Set(
            descendantsOf(row, elements).flatMap(
              (box) => toggleKindOf(box) ?? [],
            ),
          ),
      )
      const kinds = new Set(byRow.flatMap((found) => [...found]))
      const [first] = rows
      if (!first || kinds.size < 2 || byRow.some((found) => found.size > 1))
        return []
      return [
        {
          rule: 'mixed-toggles',
          severity: 'error',
          message: `${String(rows.length)} like rows turn things on and off with different controls (${[...kinds].join(', ')}); use one`,
          subject: first.selector,
          identity: first.signature,
        },
      ]
    })
