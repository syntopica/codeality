import type { ElementBox } from '@/model/ElementBox.js'
import { isTile } from '@/rules/isTile.js'
import { MAX_ICON_SIDE } from '@/rules/MAX_ICON_SIDE.js'

/**
 * A tile whose size is surely its own: small as an icon, or round as an
 * avatar. A larger square may be a grid cell as wide as its container allows.
 */
export const hasOwnSize = (box: ElementBox): boolean =>
  isTile(box) &&
  (Math.max(box.width, box.height) <= MAX_ICON_SIDE ||
    box.borderRadius >= Math.min(box.width, box.height) / 2)
