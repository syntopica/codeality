import type { Viewport } from '@/model/Viewport.js'

/** A window a phone would have. */
export const isPhoneViewport = ({ width, mobile }: Viewport): boolean =>
  mobile === true || width <= 480
