import type { ElementBox } from '@/model/ElementBox.js'
import { holdsContent } from '@/rules/holdsContent.js'
import { isInFlow } from '@/rules/isInFlow.js'
import { sidePanelsOf } from '@/rules/sidePanelsOf.js'

/**
 * Static or sticky panels in a column beside `main` that the header runs
 * over, however short: they set where `main` starts. An empty spacer is no
 * panel, and a header that starts beside the panel, in the column of `main`,
 * still has to line up with it.
 */
export const columnRailsOf = (
  main: ElementBox,
  banner: ElementBox,
  elements: ElementBox[],
): ElementBox[] =>
  sidePanelsOf(main, elements).filter(
    (panel) =>
      isInFlow(panel) &&
      panel.x < banner.x + banner.width &&
      banner.x < panel.x + panel.width &&
      holdsContent(panel, elements),
  )
