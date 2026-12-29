import type { ElementBox } from '@/model/ElementBox.js'

/** A button by its tag or its role. */
export const isButton = ({ tag, role }: ElementBox): boolean =>
  tag === 'button' || role === 'button'
