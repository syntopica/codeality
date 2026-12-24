/// The word boundaries `snakeCase` splits on, and the words they would cut.
abstract final class SnakeCasePatterns {
  static final RegExp lowerToUpper = RegExp('([a-z0-9])([A-Z])');
  static final RegExp acronymEnd = RegExp('([A-Z]+)([A-Z][a-z])');

  /// An initialism with its version, as in `IPv4` and `UUIDv7`, or `OAuth`. A
  /// lone capital stays a word, as in `IsATest`, `PlanBv2` and `OAuthor`.
  static final RegExp mixedCaseInitialism = RegExp(
    '(?:[A-Z]{2,}|^i[A-Z]+)v(?=[0-9])|(?:(?<![A-Z])O|^o)Auth(?![a-z])',
  );
}
