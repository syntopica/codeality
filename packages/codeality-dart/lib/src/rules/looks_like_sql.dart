import 'search_sql_chain.dart';
import 'sql_patterns.dart';
import 'strip_sql_comments.dart';

/// Whether [text] is a SQL statement rather than prose about one.
///
/// "Delete from favorites" is a label and "DELETE FROM users" a statement, so
/// uppercase keywords are enough, and a statement in any other case has to
/// start the text and show a second sign of SQL, such as a clause.
bool looksLikeSql(String text) {
  final raw = stripSqlComments(text);
  if (SqlPatterns.laidOut.hasMatch(raw)) return true;
  final normalised = raw.replaceAll(RegExp(r'\s+'), ' ').trim();
  bool matches(List<RegExp> chain) => searchSqlChain(chain, normalised) != null;
  if (SqlPatterns.cased.any(matches) || SqlPatterns.anyCase.any(matches)) {
    return true;
  }
  final select = searchSqlChain(SqlPatterns.select, normalised);
  if (select == null) return false;
  // The head of the select takes one character of the columns.
  final columns = normalised.substring(select[0].end - 1, select[1].start);
  return SqlPatterns.columns.hasMatch(columns) ||
      SqlPatterns.clause.hasMatch(normalised);
}
