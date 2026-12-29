import Foundation

/// Whether [text] is a SQL statement rather than prose about one. "Delete from
/// favorites" is a label and "DELETE FROM users" a statement, so uppercase
/// keywords are enough, and a statement in any other case has to start the text
/// and show a second sign of SQL, such as a clause.
func looksLikeSql(_ text: String) -> Bool {
  let raw = stripSqlComments(text)
  if searchSqlChain([SqlChains.laidOut], raw) != nil { return true }
  let normalised = raw.split(whereSeparator: \.isWhitespace).joined(separator: " ")
  if SqlChains.statements.contains(where: { searchSqlChain($0, normalised) != nil }) { return true }
  guard let select = searchSqlChain(SqlChains.select, normalised) else { return false }
  // The head of the select takes one character of the columns.
  let from = NSMaxRange(select[0]) - 1
  let columns = (normalised as NSString).substring(
    with: NSRange(location: from, length: select[1].location - from))
  return searchSqlChain([SqlChains.columns], columns) != nil
    || searchSqlChain([SqlChains.clause], normalised) != nil
}
