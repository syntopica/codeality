import '../model/finding.dart';

/// The outcome of running the structural rules over a project.
final class CheckResult {
  const CheckResult({
    required this.roots,
    required this.scannedFiles,
    required this.findings,
    required this.warnings,
    this.skipped = const [],
  });

  final List<String> roots;
  final int scannedFiles;
  final List<Finding> findings;
  final List<String> warnings;

  /// Why each path argument that named an uncollected file was left out.
  final List<String> skipped;

  CheckResult withFindings(List<Finding> findings) => CheckResult(
    roots: roots,
    scannedFiles: scannedFiles,
    findings: findings,
    warnings: warnings,
    skipped: skipped,
  );
}
