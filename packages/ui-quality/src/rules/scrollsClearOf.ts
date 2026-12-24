import type { ElementBox } from '@/model/ElementBox.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'
import { isPinnedToWindow } from '@/rules/isPinnedToWindow.js'
import { windowTopOf } from '@/rules/windowTopOf.js'

/**
 * Whether page content that a bar fixed to the window covers scrolls out from
 * under it. Under a bar at the bottom, the page is tall enough to lift the
 * content's bottom above the bar's top: a phone tab bar over the rows below
 * the fold is how every such app looks before the first scroll. Under a bar at
 * the top, the content starts below the bar once the page is back at its top;
 * content the bar covers even there stays a finding.
 */
export const scrollsClearOf = (
  content: ElementBox,
  bar: ElementBox,
  snapshot: PageSnapshot,
): boolean => {
  const { elements } = snapshot
  if (!isPinnedToWindow(bar, elements)) return false
  if (isPinnedToWindow(content, elements)) return false
  const top = windowTopOf(bar, snapshot.scrollY)
  if (top + bar.height / 2 < snapshot.viewportHeight / 2)
    return content.y >= top + bar.height
  const lift = content.y + content.height - top
  return lift <= snapshot.documentHeight - snapshot.viewportHeight
}
