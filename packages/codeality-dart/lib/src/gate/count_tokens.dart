import 'package:analyzer/dart/analysis/utilities.dart';

/// The Dart tokens in [text], comments not counted.
int countTokens(String text) {
  final unit = parseString(content: text, throwIfDiagnostics: false).unit;
  var count = 0;
  for (
    var token = unit.beginToken;
    !token.isEof && token.next != null;
    token = token.next!
  ) {
    count++;
  }
  return count;
}
