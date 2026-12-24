import 'package:analyzer/dart/ast/token.dart';

import '../parsing/source_file.dart';

/// Every `//` and `///` comment of [file], in order. Read from the tokens, so
/// comment marks inside a string do not count; a comment hangs off the token
/// after it, the last one off the end of the file.
Iterable<Token> lineComments(SourceFile file) sync* {
  Token? token = file.unit.beginToken;
  while (token != null) {
    for (
      Token? comment = token.precedingComments;
      comment != null;
      comment = comment.next
    ) {
      if (comment.type == TokenType.SINGLE_LINE_COMMENT) yield comment;
    }
    if (token.isEof) return;
    token = token.next;
  }
}
