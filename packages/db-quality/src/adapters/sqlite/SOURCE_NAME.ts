/**
 * A name after `FROM`, `JOIN`, `UPDATE`, `INTO` or a comma, with its schema
 * and alias, each plain or in any of the quotes SQLite reads. The lead is a
 * lookbehind: `SELECT a, b FROM jobs j` must not let the comma branch consume
 * the FROM that introduces the real table.
 */
export const SOURCE_NAME =
  /(?<=(?<lead>\b(?:from|join|update|into)\s+|,\s*))(?:(?<schema>"[^"]+"|\[[^\]]+\]|`[^`]+`|\w+)\s*\.\s*)?(?<target>"[^"]+"|\[[^\]]+\]|`[^`]+`|\w+)(?:(?:\s+as)?\s+(?<alias>"[^"]+"|\[[^\]]+\]|`[^`]+`|\w+))?/gi
