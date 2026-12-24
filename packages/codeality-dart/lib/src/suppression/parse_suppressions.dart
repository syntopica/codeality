import '../parsing/source_file.dart';
import 'line_comments.dart';
import 'suppression.dart';
import 'suppression_patterns.dart';

/// Every suppression comment in [file]. A file-wide one without a reason is
/// not a suppression.
List<Suppression> parseSuppressions(SourceFile file) => [
  for (final comment in lineComments(file))
    if (SuppressionPatterns.fileWide.firstMatch(comment.lexeme)
        case final match?)
      Suppression(match.namedGroup('code')!, null)
    else if (SuppressionPatterns.inline.firstMatch(comment.lexeme)
        case final match?)
      Suppression(
        match.namedGroup('code')!,
        file.lineInfo.getLocation(comment.offset).lineNumber,
      ),
];
