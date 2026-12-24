import '../baseline/fingerprint.dart';
import '../baseline/fingerprint_context.dart';
import '../config/dart_config.dart';
import '../model/finding.dart';
import '../parsing/parse_source_file.dart';
import '../traversal/collect_source_files.dart';
import '../traversal/select_files.dart';
import 'check_result.dart';
import 'check_source_file.dart';
import 'compare_findings.dart';

/// Run every structural rule over the project, fingerprinting each finding.
/// [only] restricts the files; [failFast] stops after the first file with
/// findings.
CheckResult checkProject(
  String projectRoot,
  DartConfig config, {
  List<String> only = const [],
  bool failFast = false,
}) {
  final warnings = <String>[];
  final skipped = <String>[];
  final paths = selectFiles(
    projectRoot,
    collectSourceFiles(projectRoot, config, warn: warnings.add),
    only,
    warn: skipped.add,
  );
  final findings = <Finding>[];
  var scannedFiles = 0;
  for (final path in paths) {
    scannedFiles++;
    final file = parseSourceFile(projectRoot, path, config);
    for (final finding in checkSourceFile(file, config, warn: warnings.add)) {
      findings.add(
        finding.withBaseline(
          fingerprint(
            'structure',
            finding.code.code,
            finding.location.path,
            fingerprintContext(finding, file.text),
          ),
          'new',
        ),
      );
    }
    if (failFast && findings.isNotEmpty) break;
  }
  findings.sort(compareFindings);
  return CheckResult(
    roots: [...config.sourceRoots, ...config.testRoots],
    scannedFiles: scannedFiles,
    findings: findings,
    warnings: warnings,
    skipped: skipped,
  );
}
