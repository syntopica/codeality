import '../model/finding.dart';
import '../model/rule_code.dart';

/// The [recorded] structure debt without the parse errors among [findings]. A
/// baseline accepts broken policies, never a file that was not checked, so an
/// entry an older release recorded for one covers nothing.
Map<String, int> acceptedDebt(
  Map<String, int> recorded,
  List<Finding> findings,
) {
  final parseErrors = {
    for (final finding in findings)
      if (finding.code == RuleCode.bdt000) finding.fingerprint,
  };
  return {
    for (final MapEntry(key: fingerprint, value: count) in recorded.entries)
      if (!parseErrors.contains(fingerprint)) fingerprint: count,
  };
}
