/** Text that starts with a colour emoji. Flags are data, and signs such as © or ↗ are type, so neither counts. */
export const EMOJI_LEAD =
  /^(?!\p{Regional_Indicator})(?:\p{Emoji_Presentation}|\p{Emoji}\uFE0F)/u
