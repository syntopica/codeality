import { UNIT_TEXT } from '@/rules/UNIT_TEXT.js'

/** Whether a text names a unit that no number of its own takes: "2 × €" does, "12 €" and "€12" do not. */
export const hasLooseUnit = (text: string): boolean => {
  const unit = UNIT_TEXT.exec(text)
  if (!unit) return false
  const before = text.slice(0, unit.index).trimEnd()
  const after = text.slice(unit.index + unit[0].length).trimStart()
  return !/\d$/.test(before) && !/^\d/.test(after)
}
