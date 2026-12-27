import type { RawFinding } from '@/model/RawFinding.js'
import { amountFormatOf } from '@/rules/amountFormatOf.js'
import { childrenIndexOf } from '@/rules/childrenIndexOf.js'
import { columnFormats } from '@/rules/columnFormats.js'
import { columnTextsOf } from '@/rules/columnTextsOf.js'
import { dateFormatOf } from '@/rules/dateFormatOf.js'
import { MIN_FORMAT_ROWS } from '@/rules/MIN_FORMAT_ROWS.js'
import { rowTablesOf } from '@/rules/rowTablesOf.js'
import type { Rule } from '@/rules/Rule.js'

// "Jan 4, 2027" over "5/1/2027" over "2027-01-06": the reader decodes each
// cell instead of scanning the column. One column of dates or amounts is
// written one way.
export const mixedColumnFormat: Rule = ({ elements }) => {
  const children = childrenIndexOf(elements)
  return rowTablesOf(elements, children, MIN_FORMAT_ROWS).flatMap(
    ({ parent, cells }) =>
      columnTextsOf(cells, children).flatMap((texts, column) =>
        [
          { kind: 'dates', samples: columnFormats(texts, dateFormatOf) },
          { kind: 'amounts', samples: columnFormats(texts, amountFormatOf) },
        ]
          .filter(({ samples }) => samples.size > 1)
          .map(({ kind, samples }): RawFinding => ({
            rule: 'mixed-column-format',
            severity: 'error',
            message: `column ${String(column + 1)} writes its ${kind} ${String(samples.size)} ways (${[...samples.values()].map((text) => `"${text}"`).join(', ')}); use one format`,
            subject: parent?.selector ?? '',
            identity: `${parent?.signature ?? ''}:${String(column)}:${kind}`,
          })),
      ),
  )
}
