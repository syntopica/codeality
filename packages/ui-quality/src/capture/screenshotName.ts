import { createHash } from 'node:crypto'

import { routeFileName } from '@/capture/routeFileName.js'
import type { Screen } from '@/model/Screen.js'
import { viewportLabel } from '@/model/viewportLabel.js'

export const screenshotName = (screen: Screen): string => {
  const route = routeFileName(screen.route)
  const size = viewportLabel(screen.viewport).replaceAll(' ', '-')
  const state = screen.disclosure
    ? '.disclosure-' +
      createHash('sha256').update(screen.disclosure).digest('hex').slice(0, 16)
    : ''
  const ticked = screen.selection ? `.ticked-${String(screen.selection)}` : ''
  const stressed = screen.stress
    ? `.stressed-${screen.stress.replaceAll(' ', '-')}`
    : ''
  return `${route}.${size}.${screen.colorScheme}${state}${ticked}${stressed}.png`
}
