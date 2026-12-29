import 'sql_patterns.dart';

/// Replaces every `<word>` by its fragment and splits at every `<gap>`.
///
/// A fragment may use the ones below it, so the order is part of the table.
List<RegExp> compileSqlChain(String pattern, {bool caseSensitive = true}) =>
    SqlPatterns.fragments.entries
        .fold(
          pattern,
          (text, fragment) => text.replaceAll(fragment.key, fragment.value),
        )
        .split('<gap>')
        .map((part) => RegExp(part, caseSensitive: caseSensitive))
        .toList();
