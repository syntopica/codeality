import type { ElementBox } from '@/model/ElementBox.js'
import type { Rgba } from '@/model/Rgba.js'

/** The page's boxes and its canvas colour, which ragged-column reads to tell a card from bare text. */
export type RaggedScene = { elements: ElementBox[]; canvas: Rgba }
