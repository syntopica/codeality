import type { DisableEntry } from '@/config/DisableEntry.js'
import { isDisabled } from '@/config/isDisabled.js'
import type { AxeViolation } from '@/model/AxeViolation.js'

/**
 * Drops the elements a `disable` entry covers, so the count and the example of
 * each violation come from the rest. A violation without elements (the audit
 * timeout) is left to the finding filter.
 */
export const enabledAxeViolations = (
  violations: AxeViolation[],
  route: string,
  entries: DisableEntry[],
): AxeViolation[] =>
  violations.flatMap((violation) => {
    if (violation.nodes.length === 0) return [violation]
    const nodes = violation.nodes.filter(
      (node) =>
        !isDisabled(
          {
            rule: `a11y/${violation.id}`,
            route,
            subject: node.target,
            message: `${violation.help}; e.g. ${node.summary}`,
          },
          entries,
        ),
    )
    return nodes.length === 0 ? [] : [{ ...violation, nodes }]
  })
