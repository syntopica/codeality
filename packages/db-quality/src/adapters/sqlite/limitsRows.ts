import { topLevelWordEnd } from '@/sql/topLevelWordEnd.js'

/** Whether a statement ends in a LIMIT under `maxRows`. A parameter counts, its value is not known here; a negative number is no limit, and `LIMIT a, b` skips rows. */
export const limitsRows = (text: string, maxRows: number): boolean => {
  const end = topLevelWordEnd(text, 'limit')
  const bound =
    end === undefined
      ? undefined
      : /^\s*(?:(?<rows>\d+)|\?\d*|[:@$]\w+)\s*$/.exec(text.slice(end))
  return !!bound && Number(bound.groups?.['rows'] ?? 0) < maxRows
}
