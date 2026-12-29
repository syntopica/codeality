/// [text] with a line break where each SQL comment was.
///
/// A `/*` past the last `*/` never closes, so nothing is searched for it: a
/// minified script holds thousands of them, in strings such as `image/*`.
String stripSqlComments(String text) {
  // A line comment, or where a block comment opens.
  final opener = RegExp(r'/\*|(?:^|\n)[^\S\n]*--[^\n]*');
  final lastCloser = text.lastIndexOf('*/');
  final kept = <String>[];
  var start = 0;
  var position = 0;
  while (true) {
    final comment = opener.allMatches(text, position).firstOrNull;
    if (comment == null) break;
    position = comment.end;
    if (comment[0] == '/*') {
      if (position > lastCloser) continue;
      position = text.indexOf('*/', position) + 2;
    }
    kept.add(text.substring(start, comment.start));
    start = position;
  }
  return [...kept, text.substring(start)].join('\n');
}
