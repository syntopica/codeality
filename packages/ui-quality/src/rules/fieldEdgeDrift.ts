import type { ElementBox } from '@/model/ElementBox.js'
import type { RawFinding } from '@/model/RawFinding.js'
import { containingFrameOf } from '@/rules/containingFrameOf.js'
import { isBoxedField } from '@/rules/isBoxedField.js'
import { MAX_FIELD_DRIFT } from '@/rules/MAX_FIELD_DRIFT.js'
import { mostCommon } from '@/rules/mostCommon.js'
import type { Rule } from '@/rules/Rule.js'

// Stacked fields of one card share a left edge. One that starts 2 to 12px off
// is a stray margin; further off, it is a second column or an indent.
export const fieldEdgeDrift: Rule = ({ elements }) => {
  const byFrame = new Map<number | null, ElementBox[]>()
  for (const field of elements.filter(isBoxedField)) {
    const frame = containingFrameOf(field, elements)?.id ?? null
    byFrame.set(frame, [...(byFrame.get(frame) ?? []), field])
  }
  return [...byFrame.values()].flatMap((fields) => {
    const edge = mostCommon(fields.map(({ x }) => x))
    return fields.flatMap((field): RawFinding[] => {
      const drift = Math.abs(field.x - (edge ?? field.x))
      if (drift < 2 || drift > MAX_FIELD_DRIFT) return []
      return [
        {
          rule: 'field-edge-drift',
          severity: 'error',
          message: `this field starts ${String(drift)}px off the left edge of the fields it is stacked with; line them up`,
          subject: field.selector,
          identity: field.selector,
        },
      ]
    })
  })
}
