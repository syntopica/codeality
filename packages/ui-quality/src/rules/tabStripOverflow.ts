import type { RawFinding } from '@/model/RawFinding.js'
import { itemNameOf } from '@/rules/itemNameOf.js'
import type { Rule } from '@/rules/Rule.js'
import { sidewaysScrollerOf } from '@/rules/sidewaysScrollerOf.js'
import { tabsOutsideOf } from '@/rules/tabsOutsideOf.js'
import { tabStripsOf } from '@/rules/tabStripsOf.js'

// The page is no wider than the screen, so nothing else reports it, yet the
// last tabs are out of sight and nothing says there are more.
export const tabStripOverflow: Rule = ({ elements }) => {
  const findings = new Map<number, RawFinding>()
  for (const strip of tabStripsOf(elements)) {
    const scroller = sidewaysScrollerOf(strip, elements)
    if (!scroller) continue
    const outside = tabsOutsideOf(scroller, elements)
    if (outside.length === 0) continue
    const names = outside
      .map((tab) => itemNameOf(tab, elements))
      .filter(Boolean)
      .map((name) => `"${name}"`)
    findings.set(scroller.id, {
      rule: 'tab-strip-overflow',
      severity: 'error',
      message: `the tab or navigation strip scrolls sideways and leaves ${String(outside.length)} of its items out of sight${names.length > 0 ? ` (${names.join(', ')})` : ''}; wrap them or move the rest into a menu`,
      subject: scroller.selector,
      identity: scroller.selector,
    })
  }
  return [...findings.values()]
}
