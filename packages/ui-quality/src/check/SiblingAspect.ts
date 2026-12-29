import type { ScreenParts } from '@/model/ScreenParts.js'

/** One shared part to compare: its name in a finding and the screen's value for it. */
export type SiblingAspect = {
  key: keyof ScreenParts
  label: string
  /** How far two numbers may differ and still be the same. */
  tolerance: number
}
