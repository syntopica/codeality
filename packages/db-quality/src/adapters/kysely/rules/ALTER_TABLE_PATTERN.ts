/** An `alter table` up to its first action. */
export const ALTER_TABLE_PATTERN =
  /^alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?(?:"[^"]*"|`[^`]*`|[^\s"`])+\s+/i
