import type { ElementBox } from '@/model/ElementBox.js'

/** Text a record shows, not the name of something to press or pick. */
export const isRecordText = ({ tag, role, isControl }: ElementBox): boolean =>
  !isControl && tag !== 'button' && tag !== 'option' && role !== 'button'
