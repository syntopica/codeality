import type { ElementBox } from '@/model/ElementBox.js'

/** Where a box pinned to the window is drawn in it, whatever the page has scrolled. */
export const windowTopOf = (pinned: ElementBox, scrollY: number): number =>
  pinned.y - scrollY
