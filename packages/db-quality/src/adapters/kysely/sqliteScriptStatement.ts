// The shell reads its input by lines: outside a statement a line that starts
// with `.` is a command of its own, and a line with only `go` or `/` ends one.
// So the comments go, and every line break outside quotes becomes a space;
// one inside a string is data and stays.
/** One statement as the sqlite3 shell can read it from its input: a leading space, no comment, no line break outside quotes, and its `;`. */
export const sqliteScriptStatement = (sql: string): string => {
  const text = sql.replaceAll(
    /'[^']*'|"[^"]*"|`[^`]*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|\s+/g,
    (part) => (/^['"`[]/.test(part) ? part : ' '),
  )
  return ` ${text.trim()};\n`
}
