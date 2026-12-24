import { namesColumn } from '@/rules/namesColumn.js'
import { topLevelText } from '@/sql/topLevelText.js'

/** True for a `select` that reads no table and no column of the row: PostgreSQL runs it once per query, as an initplan. */
export const isEvaluatedOnce = (select: string): boolean =>
  !/\bfrom\b/.test(topLevelText(select).replaceAll(/\bdistinct from\b/g, '')) &&
  !namesColumn(select)
