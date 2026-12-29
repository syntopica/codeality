import type { Screen } from '@/model/Screen.js'
import { viewportLabel } from '@/model/viewportLabel.js'

export const screenLabel = (screen: Screen): string =>
  `${viewportLabel(screen.viewport)} ${screen.colorScheme}${screen.disclosure ? ` disclosure ${screen.disclosure}` : ''}${screen.selection ? ` ticked ${String(screen.selection)} row${screen.selection > 1 ? 's' : ''}` : ''}${screen.stress ? ` stressed ${screen.stress}` : ''}`
