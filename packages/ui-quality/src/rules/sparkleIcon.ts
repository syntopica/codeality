import { isUserContent } from '@/rules/isUserContent.js'
import type { Rule } from '@/rules/Rule.js'
import { SPARKLE_NAME } from '@/rules/SPARKLE_NAME.js'
import { SPARKLE_TEXT } from '@/rules/SPARKLE_TEXT.js'

// Opt-in, through `enable: ["sparkle-icon"]`: the sparkle says "made with AI"
// and not what the button does, but many products use it as their mark for AI.
// Known by the name its icon set leaves on the svg; an unnamed drawing is not
// recognised.
export const sparkleIcon: Rule = ({ elements }, context) => {
  if (!context.enabled.includes('sparkle-icon')) return []
  return elements
    .filter(
      (box) =>
        (SPARKLE_NAME.test(box.svgName ?? '') || SPARKLE_TEXT.test(box.text)) &&
        !isUserContent(box, elements),
    )
    .map((box) => ({
      rule: 'sparkle-icon',
      severity: 'error',
      message:
        'a sparkle stands for "AI" and not for what this does; use an icon of the action, or none',
      subject: box.selector,
      identity: box.signature,
    }))
}
