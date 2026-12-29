import type { SiblingAspect } from '@/check/SiblingAspect.js'

export const SIBLING_ASPECTS: SiblingAspect[] = [
  { key: 'toolbar', label: 'toolbar controls or their order', tolerance: 0 },
  { key: 'checkboxes', label: 'checkbox column', tolerance: 0 },
  { key: 'headerHeight', label: 'header height', tolerance: 4 },
  { key: 'tabStyle', label: 'tab style', tolerance: 0 },
  { key: 'primaryPlace', label: 'place of the primary button', tolerance: 0 },
]
