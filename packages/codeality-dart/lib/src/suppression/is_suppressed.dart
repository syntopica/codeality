import '../model/finding.dart';
import '../model/rule_code.dart';
import 'file_level_rules.dart';
import 'suppression.dart';

/// Whether a suppression covers [finding]: for the whole file, or on the first
/// or last line of what it reports. An inline one never covers a file-level
/// rule, and nothing covers a parse failure: a file that does not parse was not
/// checked.
bool isSuppressed(Finding finding, List<Suppression> suppressions) {
  if (finding.code == RuleCode.bdt000) return false;
  final lines = {
    null,
    if (!fileLevelRules.contains(finding.code)) ...{
      finding.location.line,
      ?finding.endLine,
    },
  };
  return suppressions.any(
    (suppression) =>
        suppression.code == finding.code.code &&
        lines.contains(suppression.line),
  );
}
