import 'sql_patterns.dart';

/// Whether [text] is a SQL statement rather than prose about one.
///
/// "Delete from favorites" is a label and "DELETE FROM users" a statement, so
/// uppercase keywords are enough, and a statement in any other case has to
/// start the text and show a second sign of SQL, such as a clause.
bool looksLikeSql(String text) {
  final raw = text.replaceAll(SqlPatterns.comment, '\n');
  if (SqlPatterns.laidOut.hasMatch(raw)) return true;
  final normalised = raw.replaceAll(RegExp(r'\s+'), ' ').trim();
  if (SqlPatterns.cased.any((shape) => shape.hasMatch(normalised)) ||
      SqlPatterns.anyCase.any((shape) => shape.hasMatch(normalised))) {
    return true;
  }
  final match = SqlPatterns.select.firstMatch(normalised);
  if (match == null) return false;
  return SqlPatterns.columns.hasMatch(match.group(1)!) ||
      SqlPatterns.clause.hasMatch(normalised);
}
