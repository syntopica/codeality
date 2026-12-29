import type { ElementBox } from '@/model/ElementBox.js'

/** The tab lists and navigation regions of a screen. */
export const tabStripsOf = (elements: ElementBox[]): ElementBox[] =>
  elements.filter(
    ({ role, tag }) =>
      role === 'tablist' || role === 'navigation' || tag === 'nav',
  )
