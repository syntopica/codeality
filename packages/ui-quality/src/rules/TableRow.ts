import type { ElementBox } from '@/model/ElementBox.js'

/** A table row, how many cells it holds, and whether one of them shows two lines or more. */
export type TableRow = { row: ElementBox; cellCount: number; wraps: boolean }
