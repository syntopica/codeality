import { clippedPopover } from '@/rules/clippedPopover.js'
import { darkSchemeIncomplete } from '@/rules/darkSchemeIncomplete.js'
import { nestedModal } from '@/rules/nestedModal.js'
import { pageScrollThread } from '@/rules/pageScrollThread.js'
import type { Rule } from '@/rules/Rule.js'
import { seeThroughLayer } from '@/rules/seeThroughLayer.js'
import { zIndexSprawl } from '@/rules/zIndexSprawl.js'

/** The rules about layers, theming and scrolling: popovers, dialogs, z-index, the dark scheme and long threads. */
export const STRUCTURE_RULES: Rule[] = [
  clippedPopover,
  darkSchemeIncomplete,
  nestedModal,
  pageScrollThread,
  seeThroughLayer,
  zIndexSprawl,
]
