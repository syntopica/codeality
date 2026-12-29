/**
 * A log line with its dates and clock times replaced by `<time>`, so that one
 * message logged on two runs is one finding: ISO and numeric dates, epoch
 * milliseconds and times with seconds.
 */
export const untimedText = (text: string): string =>
  text
    .replaceAll(
      /\d{4}-\d\d-\d\d(?:[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?)?/g,
      '<time>',
    )
    .replaceAll(
      /\b(?:\d{1,2}[/.]\d{1,2}[/.]\d{4}|\d{1,2}:\d\d:\d\d(?:\.\d+)?|1\d{12})\b/g,
      '<time>',
    )
