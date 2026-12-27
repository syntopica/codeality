import { descendantsOf } from '@/rules/descendantsOf.js'
import { fieldGroupsOf } from '@/rules/fieldGroupsOf.js'
import { hasHelperText } from '@/rules/hasHelperText.js'
import { insideLabel } from '@/rules/insideLabel.js'
import { isHelperText } from '@/rules/isHelperText.js'
import { MIN_HELPED_FIELDS } from '@/rules/MIN_HELPED_FIELDS.js'
import type { Rule } from '@/rules/Rule.js'

// Opt-in, through `enable: ["helper-text-every-field"]`: a line of help under
// every field is mostly the label said twice, but a form about tax or health
// may need each one, and a rule cannot read which it is. Only labels stacked
// above their fields count.
export const helperTextEveryField: Rule = (snapshot, context) => {
  if (!context.enabled.includes('helper-text-every-field')) return []
  const { elements } = snapshot
  return elements
    .filter((element) => element.tag === 'form')
    .flatMap((form) => {
      const groups = fieldGroupsOf(form, elements)
      const texts = descendantsOf(form, elements).filter(
        (box) => isHelperText(box) && !insideLabel(box, elements),
      )
      if (
        groups.length < MIN_HELPED_FIELDS ||
        !groups.every((group) => hasHelperText(group, texts))
      )
        return []
      return [
        {
          rule: 'helper-text-every-field',
          severity: 'error' as const,
          message: `all ${String(groups.length)} fields carry a helper text; keep it where the label is not enough`,
          subject: form.selector,
          identity: form.selector,
        },
      ]
    })
}
