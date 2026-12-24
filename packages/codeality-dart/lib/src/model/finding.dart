import 'location.dart';
import 'rule_code.dart';

/// One structural rule violation.
final class Finding {
  const Finding({
    required this.code,
    required this.message,
    required this.location,
    this.subject,
    this.context,
    this.endLine,
    this.fingerprint = '',
    this.baselineState = 'new',
  });

  final RuleCode code;
  final String message;
  final Location location;

  /// The thing that is wrong, when the rule names one (a symbol, a segment).
  final String? subject;

  /// What identifies the finding in its file, when its line is not enough.
  final String? context;

  /// The last line of the offending code, when a comment there may cover the
  /// finding: nothing can follow the first line of a multi-line string.
  final int? endLine;
  final String fingerprint;
  final String baselineState;

  Finding withBaseline(String fingerprint, String baselineState) => Finding(
    code: code,
    message: message,
    location: location,
    subject: subject,
    context: context,
    endLine: endLine,
    fingerprint: fingerprint,
    baselineState: baselineState,
  );
}
