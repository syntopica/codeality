import type { RawFinding } from '@/model/RawFinding.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { clippedSelectFinding } from '@/rules/clippedSelectFinding.js'
import { clipsOverflow } from '@/rules/clipsOverflow.js'
import { isScrolledOutOfClip } from '@/rules/isScrolledOutOfClip.js'
import { ownOverflowFinding } from '@/rules/ownOverflowFinding.js'
import type { Rule } from '@/rules/Rule.js'
import { SCROLLABLE } from '@/rules/SCROLLABLE.js'
import { squeezedLineFinding } from '@/rules/squeezedLineFinding.js'
import { truncatedBesideSlackFindings } from '@/rules/truncatedBesideSlackFindings.js'

// Ways text is cut without telling the reader. First, the element clips its own
// overflow with no ellipsis, or it grows past an ancestor that clips. The
// second is the `truncate` that never fires because a flex child without
// `min-width: 0` is as wide as its text. A horizontal scroller between the
// text and the clipper keeps the text reachable: a tab strip or a wide table
// scrolled sideways is not cut, so the search stops there. A clipper that
// ends in an ellipsis tells the reader, so a suffix it hides is not silent.
// A select is cut a third way, by a content box shorter than its line. An
// ellipsis beside unused room is the fourth: it hides what would have fitted.
// The fifth is vertical: a clipped box lower than one line of its text.
// Text wholly outside its clipper is not cut: it is the next slide of a
// carousel, waiting for its turn, unless it is a column of a table in view.
export const textClipped: Rule = (snapshot) => {
  const findings: RawFinding[] = snapshot.elements
    .flatMap((element) => [
      clippedSelectFinding(element),
      squeezedLineFinding(element, snapshot.elements),
    ])
    .filter((finding) => finding !== null)
  findings.push(...truncatedBesideSlackFindings(snapshot.elements))
  for (const element of snapshot.elements) {
    if (element.text === '') continue
    const own = ownOverflowFinding(element)
    if (own) {
      findings.push(own)
      continue
    }
    const clipper = ancestorsOf(element, snapshot.elements).find(
      (ancestor) =>
        clipsOverflow(ancestor) || SCROLLABLE.has(ancestor.overflowX),
    )
    if (
      !clipper ||
      !clipsOverflow(clipper) ||
      clipper.textOverflow === 'ellipsis' ||
      isScrolledOutOfClip(element, clipper, snapshot.elements)
    )
      continue
    const past = Math.max(
      element.x + element.width - (clipper.x + clipper.width),
      clipper.x - element.x,
    )
    if (past > 1) {
      findings.push({
        rule: 'text-clipped',
        severity: 'error',
        message: `text runs ${String(past)}px past ${clipper.selector}, which clips it: "${element.text}"`,
        subject: element.selector,
        identity: element.selector,
      })
    }
  }
  return findings
}
