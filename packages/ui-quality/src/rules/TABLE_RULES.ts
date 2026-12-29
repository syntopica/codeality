import { badgeEveryRow } from '@/rules/badgeEveryRow.js'
import { idFirstColumn } from '@/rules/idFirstColumn.js'
import { redundantColumn } from '@/rules/redundantColumn.js'
import { repeatedRowAction } from '@/rules/repeatedRowAction.js'
import { rowHeightScale } from '@/rules/rowHeightScale.js'
import { rowLinkOnly } from '@/rules/rowLinkOnly.js'
import type { Rule } from '@/rules/Rule.js'
import { starvedColumn } from '@/rules/starvedColumn.js'
import { stickyTableHeader } from '@/rules/stickyTableHeader.js'
import { tableWithoutControls } from '@/rules/tableWithoutControls.js'

/** The rules about data tables and lists: what leads the row, how tall rows are, what opens them, what marks them and whether the header follows. */
export const TABLE_RULES: Rule[] = [
  badgeEveryRow,
  idFirstColumn,
  redundantColumn,
  repeatedRowAction,
  rowHeightScale,
  rowLinkOnly,
  starvedColumn,
  stickyTableHeader,
  tableWithoutControls,
]
