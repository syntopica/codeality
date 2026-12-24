import type { ElementBox } from '@/model/ElementBox.js'
import type { ContentItem } from '@/rules/ContentItem.js'

/** An element's own one-line text as an item of its row. */
export const ownTextItem = (box: ElementBox): ContentItem => {
  const centre = box.firstTextLineCenterY ?? box.y + box.height / 2
  return {
    left: box.textLeft,
    right: box.textRight,
    top: centre - 1,
    bottom: centre + 1,
    needs: box.textRight - box.textLeft,
  }
}
