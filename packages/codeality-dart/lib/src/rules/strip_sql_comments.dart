import 'sql_patterns.dart';

/// [text] with a line break where each SQL comment was.
///
/// A block comment is only looked for up to the line of the last `*/`: past it,
/// every `/*` would be scanned to the end of the text and never close.
String stripSqlComments(String text) {
  final closer = text.lastIndexOf('*/');
  var end = 0;
  if (closer >= 0) {
    final lineBreak = text.indexOf('\n', closer);
    end = lineBreak < 0 ? text.length : lineBreak;
  }
  final tailComment = RegExp(
    end > 0 ? r'\n[^\S\n]*--[^\n]*' : r'(?:^|\n)[^\S\n]*--[^\n]*',
  );
  return text.substring(0, end).replaceAll(SqlPatterns.comment, '\n') +
      text.substring(end).replaceAll(tailComment, '\n');
}
