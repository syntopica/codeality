import type { RawFinding } from '@/model/RawFinding.js'
import { captionsOf } from '@/rules/captionsOf.js'
import { EMOJI_LEAD } from '@/rules/EMOJI_LEAD.js'
import { emojiRowsOf } from '@/rules/emojiRowsOf.js'
import { HAS_LETTER } from '@/rules/HAS_LETTER.js'
import type { Rule } from '@/rules/Rule.js'

// An emoji where an icon goes is drawn by the operating system: it ignores
// the text colour and looks different on each device. Judged on headings,
// buttons and navigation that start with one, and on lists whose every row
// does. A reaction button holds no words and is left alone.
export const emojiIcon: Rule = ({ elements }) => {
  const captions = captionsOf(elements).filter(
    ({ text }) => EMOJI_LEAD.test(text) && HAS_LETTER.test(text),
  )
  const spots = [
    ...captions.map(({ box, text }) => ({ box, text })),
    ...emojiRowsOf(elements).map((box) => ({ box, text: box.text })),
  ]
  return spots.map(({ box, text }): RawFinding => ({
    rule: 'emoji-icon',
    severity: 'error',
    message: `"${text}" uses an emoji as an icon; draw it with the icon set, or leave the words alone`,
    subject: box.selector,
    identity: box.signature,
  }))
}
