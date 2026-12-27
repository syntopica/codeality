import { emojiIcon } from '@/rules/emojiIcon.js'
import { eyebrowLabel } from '@/rules/eyebrowLabel.js'
import { glowShadow } from '@/rules/glowShadow.js'
import { gradientText } from '@/rules/gradientText.js'
import { ornamentCharacter } from '@/rules/ornamentCharacter.js'
import { pulsingDecoration } from '@/rules/pulsingDecoration.js'
import { purpleGradient } from '@/rules/purpleGradient.js'
import { rainbowIcons } from '@/rules/rainbowIcons.js'
import type { Rule } from '@/rules/Rule.js'
import { sideStripeAccent } from '@/rules/sideStripeAccent.js'
import { sparkleIcon } from '@/rules/sparkleIcon.js'

/** The rules for what makes a screen look machine-made: gradients, glows, stripes, eyebrows and pulses. */
export const AI_TELL_RULES: Rule[] = [
  sparkleIcon,
  rainbowIcons,
  ornamentCharacter,
  emojiIcon,
  eyebrowLabel,
  glowShadow,
  gradientText,
  pulsingDecoration,
  purpleGradient,
  sideStripeAccent,
]
