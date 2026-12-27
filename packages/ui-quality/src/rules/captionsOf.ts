import type { ElementBox } from '@/model/ElementBox.js'
import { ancestorsOf } from '@/rules/ancestorsOf.js'
import type { Caption } from '@/rules/Caption.js'
import { HEADING_TAGS } from '@/rules/HEADING_TAGS.js'
import { isActionLike } from '@/rules/isActionLike.js'
import { isUserContent } from '@/rules/isUserContent.js'
import { MAX_CAPTION_LENGTH } from '@/rules/MAX_CAPTION_LENGTH.js'
import { shownTextOf } from '@/rules/shownTextOf.js'

/**
 * The words the product itself writes: headings, buttons and navigation
 * links. Any other link may carry a title its user typed, and so may
 * everything inside authored content.
 */
export const captionsOf = (elements: ElementBox[]): Caption[] =>
  elements
    .filter(
      (box) =>
        (HEADING_TAGS.has(box.tag) ||
          (isActionLike(box) &&
            (box.tag !== 'a' ||
              ancestorsOf(box, elements).some(({ tag }) => tag === 'nav')))) &&
        !isUserContent(box, elements),
    )
    .map((box) => ({ box, text: shownTextOf(box, elements) }))
    .filter(({ text }) => text !== '' && text.length <= MAX_CAPTION_LENGTH)
