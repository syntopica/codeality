import type { ElementBox } from '@/model/ElementBox.js'
import { EYEBROW_MAX_LENGTH } from '@/rules/EYEBROW_MAX_LENGTH.js'
import { isEyebrow } from '@/rules/isEyebrow.js'

/** Whether a block is the small label over a heading: one short line, set smaller than the text under the heading or as an eyebrow. A button closes what came before. */
export const isKicker = (block: ElementBox, body: ElementBox): boolean =>
  block.lines === 1 &&
  block.tag !== 'button' &&
  block.role !== 'button' &&
  block.textLength < EYEBROW_MAX_LENGTH &&
  (block.fontSize < body.fontSize || isEyebrow(block))
