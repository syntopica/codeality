/** Matches `create [unique] index [name] on <table> [using <method>] (`, capturing uniqueness, the name and the qualified table; the column list follows. */
export const CREATE_INDEX_PATTERN =
  /^create (unique )?index (?:concurrently )?(?:if not exists )?(?:((?:"[^"]*")+|[^\s"(),.;]+) )?on (?:only )?((?:(?:"[^"]*")+|[^\s"(),.;]+)(?:\.(?:(?:"[^"]*")+|[^\s"(),.;]+))?)(?: using "?\w+"?)? ?\(/
