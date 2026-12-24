import '../config/dart_config.dart';
import '../model/finding.dart';
import '../model/module_role.dart';
import '../parsing/source_file.dart';
import '../rules/parse_error_finding.dart';
import '../suppression/idle_suppression_warnings.dart';
import '../suppression/is_suppressed.dart';
import '../suppression/parse_suppressions.dart';
import 'rule_registry.dart';

/// All structural findings for one file, minus suppressed ones. Generated
/// files are exempt from every rule. A file that does not parse gives that one
/// finding: the rules would judge the tree the parser made up to recover. A suppression that covers nothing is
/// reported through [warn].
List<Finding> checkSourceFile(
  SourceFile file,
  DartConfig config, {
  void Function(String)? warn,
}) {
  if (file.role == ModuleRole.generated || file.role == ModuleRole.excluded) {
    return const [];
  }
  final parseError = parseErrorFinding(file);
  if (parseError != null) return [parseError];
  final suppressions = parseSuppressions(file);
  if (warn != null) idleSuppressionWarnings(file, suppressions).forEach(warn);
  return [for (final rule in ruleRegistry()) ...rule.check(file, config)]
      .where((finding) => !isSuppressed(finding, suppressions))
      .toList();
}
