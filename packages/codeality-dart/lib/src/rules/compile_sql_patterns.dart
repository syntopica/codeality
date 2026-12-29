import 'compile_sql_chain.dart';

/// Joins the patterns without a `<gap>` into two chains, and gives each other
/// one its own.
///
/// Those that begin with `<start>` share it: repeated in every branch of one
/// alternation, it is tried again for each of them at every character.
List<List<RegExp>> compileSqlPatterns(
  List<String> patterns, {
  bool caseSensitive = true,
}) {
  const start = '<start>';
  final plain = patterns.where((pattern) => !pattern.contains('<gap>'));
  final anchored = plain
      .where((pattern) => pattern.startsWith(start))
      .map((pattern) => pattern.substring(start.length));
  return [
        plain.where((pattern) => !pattern.startsWith(start)).join('|'),
        '$start(?:${anchored.join('|')})',
        ...patterns.where((pattern) => pattern.contains('<gap>')),
      ]
      .map((pattern) => compileSqlChain(pattern, caseSensitive: caseSensitive))
      .toList();
}
