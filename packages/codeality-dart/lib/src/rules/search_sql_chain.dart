/// The match of every part of [chain], each searched from where the last one
/// ended, or null when one of them has none.
///
/// One pass per part, where a lazy gap inside one expression would scan to the
/// end of the text again from every place the first part matches.
List<Match>? searchSqlChain(List<RegExp> chain, String text) {
  final matches = <Match>[];
  for (final part in chain) {
    final from = matches.isEmpty ? 0 : matches.last.end;
    final match = part.allMatches(text, from).firstOrNull;
    if (match == null) return null;
    matches.add(match);
  }
  return matches;
}
