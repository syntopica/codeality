import 'snake_case.dart';
import 'snake_case_patterns.dart';

/// The file stems that spell [identifier]. The first is the one to propose:
/// `ipv4_range` for `IPv4Range`, `oauth_token` for `OAuthToken`. A second one,
/// when there is any, splits by upper and lower case alone, `i_pv4_range`,
/// which is what the tool asked for up to 0.2.0.
List<String> fileStems(String identifier) {
  final joined = identifier
      .replaceFirst(RegExp('^_+'), '')
      .replaceAllMapped(
        SnakeCasePatterns.mixedCaseInitialism,
        (m) => '${m[0]![0]}${m[0]!.substring(1).toLowerCase()}',
      );
  return {snakeCase(joined), snakeCase(identifier)}.toList();
}
