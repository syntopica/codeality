/**
 * A window size; `mobile` emulates a phone (touch, high density, iPhone user
 * agent) and `textScale` a reader who set a larger default font size.
 */
export type Viewport = {
  width: number
  height: number
  mobile?: true
  textScale?: number
}
