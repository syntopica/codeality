/**
 * End offset (exclusive) of the string or quoted identifier whose opening
 * quote is at `index`. A doubled quote stays inside, and so does a
 * backslash-escaped one when the string is written `E'...'`.
 */
export const quotedTextEnd = (sql: string, index: number): number => {
  const quote = sql[index]
  const escapes =
    quote === "'" &&
    /(?:^|[^\w$])e$/i.test(sql.slice(Math.max(0, index - 2), index))
  let end = index + 1
  while (end < sql.length) {
    if (escapes && sql[end] === '\\') end += 2
    else if (sql[end] !== quote) end += 1
    else if (sql[end + 1] === quote) end += 2
    else return end + 1
  }
  return sql.length
}
