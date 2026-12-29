import type { ColorScheme } from '@/model/ColorScheme.js'
import type { StressName } from '@/model/StressName.js'
import type { Viewport } from '@/model/Viewport.js'

/** One route rendered at one viewport in one colour scheme. */
export type Screen = {
  route: string
  /** Stable selector or position of the independently expanded disclosure. */
  disclosure?: string
  /** How many rows of the main list are ticked. */
  selection?: number
  /** The extreme value written into the rows. */
  stress?: StressName
  viewport: Viewport
  colorScheme: ColorScheme
}
