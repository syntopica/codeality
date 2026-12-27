import type { ElementBox } from '@/model/ElementBox.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { MAX_LIST_ROW_HEIGHT } from '@/rules/MAX_LIST_ROW_HEIGHT.js'
import { MIN_LIST_ROWS } from '@/rules/MIN_LIST_ROWS.js'
import { rowGroups } from '@/rules/rowGroups.js'
import { wrapsChildren } from '@/rules/wrapsChildren.js'

/** Every run of like rows stacked in one list or table body, cards and wrapping chips aside. */
export const listRowsOf = (elements: ElementBox[]): ElementBox[][] =>
  [...childrenIndexOf(elements)].flatMap(([parent, siblings]) =>
    wrapsChildren(elements[parent])
      ? []
      : rowGroups(siblings, MIN_LIST_ROWS).filter((rows) =>
          rows.every((row) => row.height <= MAX_LIST_ROW_HEIGHT),
        ),
  )
