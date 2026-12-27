import type { ElementBox } from '@/model/ElementBox.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'
import { isPainted } from '@/rules/isPainted.js'

/** A translucent layer without text of its own over at least 90% of the window: the backdrop of a dialog. */
export const isPageOverlay = (
  box: ElementBox,
  { viewportWidth, viewportHeight }: PageSnapshot,
): boolean =>
  (box.position === 'fixed' || box.position === 'absolute') &&
  box.text === '' &&
  isPainted(box.backgroundColor) &&
  box.backgroundColor[3] < 1 &&
  box.width * box.height >= viewportWidth * viewportHeight * 0.9
