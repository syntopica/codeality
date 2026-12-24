/**
 * A path or glob with a character put before each segment that starts with a
 * dot (`.` and `..` aside), so that `*` and `**` match the segment: node's
 * `matchesGlob` skips such segments and has no option for it.
 */
export const coveredDots = (text: string): string =>
  text.replaceAll(/(^|[\\/{(|,])\.(?!\.?(?:[\\/]|$))/gu, '$1\uE000.')
