// The same groups as MONEY_COLUMN_PATTERN. Nothing marks a bare name, so this
// one is only for the start of a column definition.
/** A column definition whose unquoted name says money, with its type and scale. */
export const BARE_MONEY_COLUMN_PATTERN =
  /^([^\s"'`(),;]*(?:amount|price|total|fee)[^\s"'`(),;]*)\s+(?:(?:set\s+data\s+)?type\s+)?(real|float\d*|double(?:\s+precision)?|numeric|decimal)\b(?:\s*\(\s*\d+\s*(?:,\s*(\d+)\s*)?\))?/i
