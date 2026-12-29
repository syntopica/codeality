import type { ColorScheme } from '@/model/ColorScheme.js'
import type { Viewport } from '@/model/Viewport.js'

/** One route rendered at one viewport in one colour scheme. */
export type Screen = {
  route: string
  /** Stable selector of the independently expanded disclosure. */
  disclosure?: string
  /** How many rows of the main list are ticked. */
  selection?: number
  viewport: Viewport
  colorScheme: ColorScheme
}
