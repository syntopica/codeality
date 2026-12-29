import type { Locator } from 'playwright'

import { indexOfMatch } from '@/capture/indexOfMatch.js'
import { POSITION_PREFIX } from '@/capture/POSITION_PREFIX.js'

/** The disclosure name of the button `selector` matches: its place in `buttons`. */
export const positionalDisclosure = async (
  buttons: Locator,
  selector: string,
): Promise<string> => {
  const position = await buttons.evaluateAll(indexOfMatch, selector)
  return `${POSITION_PREFIX}${String(position)}`
}
