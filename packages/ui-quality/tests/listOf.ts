import type { ElementBox } from '@/model/ElementBox.js'
import { elementBox } from '@tests/elementBox.js'

/** ul(0) with stacked 600x48 rows, each holding one box that `item` describes. */
export const listOf = (
  rows: number,
  item: (index: number) => Partial<ElementBox>,
  row: Partial<ElementBox> = {},
): ElementBox[] => [
  elementBox({ id: 0, tag: 'ul', width: 600, height: rows * 48 }),
  ...Array.from({ length: rows }, (_, index) => {
    const y = index * 48
    const id = index * 2 + 1
    return [
      elementBox({
        id,
        parent: 0,
        tag: 'li',
        signature: 'li',
        y,
        width: 600,
        height: 48,
        ...row,
      }),
      elementBox({ id: id + 1, parent: id, y, ...item(index) }),
    ]
  }).flat(),
]
