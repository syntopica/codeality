/** One emoji with no word or number beside it; flags are data and do not count. */
export const EMOJI_ONLY =
  /^(?!\p{Regional_Indicator})(?:\p{Emoji_Presentation}|\p{Emoji}\uFE0F)[^\p{L}\p{N}]*$/u
