import { TIME_PATTERNS } from '@/rules/TIME_PATTERNS.js'

/**
 * A log line with its dates and clock times replaced by `<time>`, so that one
 * message logged on two runs is one finding.
 */
export const untimedText = (text: string): string =>
  TIME_PATTERNS.reduce(
    (line, pattern) => line.replaceAll(pattern, '<time>'),
    text,
  )
