import { createHash } from 'node:crypto'

import type { Screen } from '@/model/Screen.js'
import { viewportLabel } from '@/model/viewportLabel.js'

export const screenshotName = (screen: Screen): string => {
  const route =
    screen.route.replaceAll(/[^\w-]+/g, '_').replaceAll(/^_+|_+$/g, '') ||
    'root'
  const size = viewportLabel(screen.viewport).replaceAll(' ', '-')
  const state = screen.disclosure
    ? '.disclosure-' +
      createHash('sha256').update(screen.disclosure).digest('hex').slice(0, 16)
    : ''
  return `${route}.${size}.${screen.colorScheme}${state}.png`
}
