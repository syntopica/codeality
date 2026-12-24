import 'package:analyzer/dart/ast/ast.dart';

import '../baseline/line_context.dart';
import '../parsing/source_file.dart';

/// What identifies a string [literal] that spans lines: its first line and its
/// whole text, whitespace collapsed so that indenting it changes nothing. Null
/// for a literal on one line, which that line identifies already.
String? literalContext(SourceFile file, StringLiteral literal) {
  final first = file.lineInfo.getLocation(literal.offset).lineNumber;
  if (file.lineInfo.getLocation(literal.end).lineNumber == first) return null;
  final source = file.text
      .substring(literal.offset, literal.end)
      .replaceAll(RegExp(r'\s+'), ' ');
  return '${lineContext(file.text, first)} $source';
}
