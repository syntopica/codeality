import type { ElementBox } from '@/model/ElementBox.js'
import { MAX_TILE_SIDE } from '@/rules/MAX_TILE_SIDE.js'
import { MIN_TILE_RATIO } from '@/rules/MIN_TILE_RATIO.js'

/** A small, roughly square box of a fixed size, such as an avatar: never meant to fill a column. */
export const isTile = (box: ElementBox): boolean => {
  const long = Math.max(box.width, box.height)
  const short = Math.min(box.width, box.height)
  return long <= MAX_TILE_SIDE && short >= long * MIN_TILE_RATIO
}
