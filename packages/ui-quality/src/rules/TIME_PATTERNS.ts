/**
 * The dates and clock times a log line carries, in the order to replace them:
 * ISO, with a month name (`Date.toString`, `toUTCString`), numeric, epoch
 * milliseconds, and clock times with their AM/PM and zone. A time without
 * seconds must stand alone, since `app.js:12:34` is a place in a file, and a
 * number after a slash is part of an address.
 */
export const TIME_PATTERNS = [
  /\d{4}-\d\d-\d\d(?:[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?)?/g,
  /\b(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,? )?(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},?|\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*) \d{4}\b/g,
  /(?<![\w/.])(?:\d{1,2}[/.]\d{1,2}[/.]\d{4}|\d{1,2}\/\d{1,2}\/\d\d|1\d{12})(?![\w/])/g,
  /(?:\b\d{1,2}:\d\d:\d\d(?:\.\d+)?|(?<![\w:.])\d{1,2}:\d\d(?=[ap]m\b|[^\w:]|$))(?:\s?[ap]m\b)?(?:\s(?:GMT|UTC)(?:[+-]\d\d:?\d\d)?(?: \([^)]*\))?)?/gi,
]
