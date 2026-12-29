import { ancestorsOf } from '@/rules/ancestorsOf.js'
import { isButton } from '@/rules/isButton.js'
import { isUserContent } from '@/rules/isUserContent.js'
import type { Rule } from '@/rules/Rule.js'
import { VAGUE_CAPTION } from '@/rules/VAGUE_CAPTION.js'
import { YES_CAPTION } from '@/rules/YES_CAPTION.js'

// Opt-in, through `enable: ["vague-button"]`: "Submit" and "OK" make the
// reader look elsewhere for what will happen, but several design systems
// prescribe them. The only button of a screen has nothing to be told from,
// as in a notice with one "OK". Outside a dialog a "Yes" answers the question
// beside it ("Is this page useful?").
export const vagueButton: Rule = ({ elements }, context) => {
  if (!context.enabled.includes('vague-button')) return []
  const buttons = elements.filter(
    (element) => isButton(element) && element.text !== '',
  )
  if (buttons.length < 2) return []
  return buttons
    .filter(
      (button) =>
        VAGUE_CAPTION.test(button.text) &&
        (!YES_CAPTION.test(button.text) ||
          ancestorsOf(button, elements).some(({ isDialog }) => isDialog)) &&
        !isUserContent(button, elements),
    )
    .map((button) => ({
      rule: 'vague-button',
      severity: 'error',
      message: `the button "${button.text}" does not say what it does; name the action ("Send invite", "Delete file")`,
      subject: button.selector,
      identity: `${button.signature}:${button.text}`,
    }))
}
