import type { ElementBox } from '@/model/ElementBox.js'

/** Words that are no label, control or announced error. */
export const isHelperText = (box: ElementBox): boolean =>
  box.text !== '' &&
  box.tag !== 'label' &&
  !box.tappable &&
  !box.isControl &&
  !box.live &&
  box.role !== 'alert'
